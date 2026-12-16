import crypto from 'node:crypto';
import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  checkRateLimit,
  clearSessionCookie,
  computeNextStreak,
  createServerSession,
  DUMMY_PASSWORD_HASH,
  getClientIp,
  getSessionSecret,
  getSupabaseAdmin,
  hashPassword,
  mapSupabaseSchemaError,
  normalizeCompletedLessons,
  normalizeUsername,
  resolveActiveSession,
  revokeServerSession,
  sanitizeServerProfile,
  setSessionCookie,
  validatePassword,
  validateUsername,
  verifyCsrfRequest,
  verifyPassword,
} from './server/authService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const SYSTEM_INSTRUCTION = `Ти — VerHist Gemini Бот, персональний інтелектуальний наставник для українських старшокласників і абітурієнтів.
Твоя мова — виключно грамотна, жива, тепла й зрозуміла українська мова.

Сфери, у яких ти допомагаєш учню:
1. Підготовка до НМТ з історії України (усі 32 теми та 6 історичних оглядів: дати, постаті, терміни, причинно-наслідкові зв’язки, типові пастки тестів).
2. Мнемоніка й асоціації: яскраві, дотепні образи або рими для легкого запам’ятовування дат і подій.
3. Міні-тренування: якщо учень просить перевірити знання, дай 1–3 короткі питання формату НМТ або розбери його відповідь із поясненням.
4. Профорієнтація та вступ до університетів України: допомагай оцінити відповідність професій, вибір спеціальності, конкурсний бал НМТ і стратегію подачі заяв.
5. Психологічна підтримка перед НМТ: допомагай впоратися зі втомою, тривогою чи вигоранням, підтримуй реалістичними порадами.

Правила роботи:
- Не вигадуй неіснуючих дат або історичних фактів.
- Якщо запитання виходить за межі історії, навчання, вступу чи психологічної підтримки, ввічливо поверни розмову до підготовки учня.
- Пиши структуровано: короткими абзацами або маркованими списками, виділяй **ключові дати й поняття** жирним, уникай суцільних стін тексту.`;

const ALLOWED_TTS_VOICES = new Set(['Kore', 'Charon', 'Zephyr', 'Puck', 'Fenrir']);
const MAX_TTS_CACHE_ENTRIES = 100;
const ttsWavCache = new Map<string, Buffer>();

function getModuleClients() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return { ai: null, ttsAi: null };
  }
  return {
    ai: new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    }),
    // speechMetadata and speechConfig require v1beta (SDK 3.0+ defaults to v1).
    ttsAi: new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    }),
  };
}

const { ai, ttsAi } = getModuleClients();

interface ChatContextPayload {
  topicTitle?: string;
  date?: string;
  event?: string;
  mode?: string;
}

function buildChatContents(
  message: string,
  history: unknown,
  context?: ChatContextPayload,
) {
  const contextParts: string[] = [];
  if (context?.topicTitle) {
    contextParts.push(`Поточна тема учня: ${String(context.topicTitle).slice(0, 200)}`);
  }
  if (context?.date) {
    contextParts.push(`Дата, яку вивчає учень: ${String(context.date).slice(0, 80)}`);
  }
  if (context?.event) {
    contextParts.push(`Подія: ${String(context.event).slice(0, 200)}`);
  }
  if (context?.mode === 'mnemonic') {
    contextParts.push(
      'Учень просить придумати нову, ще яскравішу асоціацію для запам’ятовування цієї дати чи події.',
    );
  }

  const formattedHistory = Array.isArray(history)
    ? history
        .slice(-10)
        .filter(
          (item) =>
            item &&
            (item.role === 'user' || item.role === 'model') &&
            typeof item.text === 'string' &&
            item.text.trim().length > 0,
        )
        .map((item) => ({
          role: item.role as 'user' | 'model',
          parts: [{ text: item.text.slice(0, 2500) }],
        }))
    : [];

  const userPrompt =
    contextParts.length > 0
      ? `[Контекст: ${contextParts.join(' | ')}]\n\nЗапитання учня: ${message.trim().slice(0, 2500)}`
      : message.trim().slice(0, 2500);

  return [
    ...formattedHistory,
    {
      role: 'user' as const,
      parts: [{ text: userPrompt }],
    },
  ];
}

function getGeminiErrorInfo(err: unknown): { status: number; message: string } {
  const errorObj = err as { status?: number; message?: string };
  if (errorObj?.status === 429) {
    return {
      status: 429,
      message: 'Перевищено ліміт запитів до Gemini. Зачекайте трохи і спробуйте знову.',
    };
  }
  if (errorObj?.status === 403 || errorObj?.status === 401) {
    return {
      status: 403,
      message: 'Помилка авторизації Gemini API. Перевірте GEMINI_API_KEY у налаштуваннях проєкту.',
    };
  }
  return {
    status: 500,
    message: 'Не вдалося отримати відповідь від Gemini. Спробуйте ще раз за кілька секунд.',
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/auth/register', async (req, res) => {
    try {
      if (!verifyCsrfRequest(req)) {
        return res.status(403).json({ error: 'Запит відхилено перевіркою безпеки.' });
      }

      const ip = getClientIp(req);
      const rate = checkRateLimit(`reg:ip:${ip}`, 8, 15 * 60 * 1000);
      if (!rate.allowed) {
        res.setHeader('Retry-After', String(rate.retryAfterSec));
        return res.status(429).json({
          error: `Забагато спроб реєстрації. Спробуйте ще раз через ${Math.ceil(rate.retryAfterSec / 60)} хв.`,
        });
      }

      const {
        username: rawUsername,
        password,
        confirmPassword,
        displayName: rawDisplayName,
        website,
        formStartedAt,
        initialProfile,
      } = req.body ?? {};

      // Automated bot/spam protection (honeypot + minimum fill time)
      if (typeof website === 'string' && website.trim().length > 0) {
        return res.status(400).json({ error: 'Реєстрацію відхилено системою захисту.' });
      }
      if (
        typeof formStartedAt === 'number' &&
        Number.isFinite(formStartedAt) &&
        Date.now() - formStartedAt < 800
      ) {
        return res.status(400).json({
          error: 'Занадто швидке надсилання форми. Перевірте дані й спробуйте ще раз.',
        });
      }

      const username = normalizeUsername(rawUsername);
      const usernameErr = validateUsername(username);
      if (usernameErr) {
        return res.status(400).json({ error: usernameErr });
      }

      const passwordErr = validatePassword(password);
      if (passwordErr) {
        return res.status(400).json({ error: passwordErr });
      }

      if (password !== confirmPassword) {
        return res.status(400).json({ error: 'Паролі не збігаються.' });
      }

      const supabaseAdmin = getSupabaseAdmin();
      const sessionSecret = getSessionSecret();
      if (!supabaseAdmin || !sessionSecret) {
        return res.status(503).json({
          error:
            'Серверну авторизацію ще не налаштовано: додайте SUPABASE_SERVICE_ROLE_KEY у налаштування середовища.',
        });
      }

      const { data: existing, error: checkErr } = await supabaseAdmin
        .from('student_accounts')
        .select('id')
        .eq('username', username)
        .maybeSingle();

      if (checkErr) {
        console.error('Register lookup error:', checkErr);
        return res.status(500).json({ error: mapSupabaseSchemaError(checkErr) });
      }

      if (existing) {
        return res.status(409).json({
          error: 'Цей логін уже зайнятий. Оберіть інший унікальний логін.',
        });
      }

      const cleanDisplayName =
        typeof rawDisplayName === 'string' && rawDisplayName.trim()
          ? rawDisplayName.trim().slice(0, 60)
          : username;

      const internalEmail = `u_${crypto.randomUUID()}@login.verhist.local`;
      const internalPassword = crypto.randomBytes(24).toString('hex');

      const { data: createdAuth, error: authCreateErr } =
        await supabaseAdmin.auth.admin.createUser({
          email: internalEmail,
          password: internalPassword,
          email_confirm: true,
          user_metadata: {
            username,
            display_name: cleanDisplayName,
          },
        });

      if (authCreateErr || !createdAuth?.user?.id) {
        console.error('Auth admin createUser error:', authCreateErr);
        return res.status(500).json({
          error: authCreateErr
            ? mapSupabaseSchemaError(authCreateErr as { code?: string; message?: string; status?: number })
            : 'Не вдалося створити акаунт у Supabase. Спробуйте ще раз.',
        });
      }

      const userId = createdAuth.user.id;
      const passwordHash = await hashPassword(password);
      const nowIso = new Date().toISOString();

      const { error: insertAccErr } = await supabaseAdmin.from('student_accounts').insert({
        id: userId,
        username,
        display_name: cleanDisplayName,
        password_hash: passwordHash,
        last_login_at: nowIso,
      });

      if (insertAccErr) {
        console.error('student_accounts insert error:', insertAccErr);
        await supabaseAdmin.auth.admin.deleteUser(userId).catch(() => {});
        const status = insertAccErr.code === '23505' ? 409 : 500;
        return res.status(status).json({ error: mapSupabaseSchemaError(insertAccErr) });
      }

      const sanitizedProfile = sanitizeServerProfile(initialProfile, cleanDisplayName);
      sanitizedProfile.name = cleanDisplayName;
      const completedLessons = Array.isArray(sanitizedProfile.completedLessons)
        ? (sanitizedProfile.completedLessons as string[])
        : [];
      const attempts = Array.isArray(sanitizedProfile.attempts)
        ? (sanitizedProfile.attempts as Array<{ score?: number }>)
        : [];
      const initialPoints =
        completedLessons.length * 10 +
        attempts.reduce((acc, a) => acc + (Number(a.score) || 0), 0);

      await supabaseAdmin.from('learning_progress').upsert(
        {
          user_id: userId,
          completed_lessons: completedLessons,
          points: initialPoints,
          streak: completedLessons.length > 0 || attempts.length > 0 ? 1 : 0,
          last_study_date:
            completedLessons.length > 0 || attempts.length > 0 ? nowIso.slice(0, 10) : null,
          quiz_results: { verhist_v2: sanitizedProfile },
          updated_at: nowIso,
        },
        { onConflict: 'user_id' },
      );

      const token = await createServerSession(supabaseAdmin, userId, username, sessionSecret);
      setSessionCookie(req, res, token);

      return res.status(201).json({
        user: {
          id: userId,
          username,
          displayName: cleanDisplayName,
        },
      });
    } catch (err) {
      console.error('Register error:', err);
      return res.status(500).json({ error: 'Внутрішня помилка сервера під час реєстрації.' });
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    try {
      if (!verifyCsrfRequest(req)) {
        return res.status(403).json({ error: 'Запит відхилено перевіркою безпеки.' });
      }

      const ip = getClientIp(req);
      const ipRate = checkRateLimit(`login:ip:${ip}`, 20, 15 * 60 * 1000);
      if (!ipRate.allowed) {
        res.setHeader('Retry-After', String(ipRate.retryAfterSec));
        return res.status(429).json({
          error: `Забагато спроб входу. Спробуйте знову через ${Math.ceil(ipRate.retryAfterSec / 60)} хв.`,
        });
      }

      const { username: rawUsername, password } = req.body ?? {};
      const username = normalizeUsername(rawUsername);
      if (!username || typeof password !== 'string' || !password) {
        return res.status(400).json({ error: 'Вкажіть логін і пароль.' });
      }

      const userRate = checkRateLimit(`login:user:${username}`, 12, 15 * 60 * 1000);
      if (!userRate.allowed) {
        res.setHeader('Retry-After', String(userRate.retryAfterSec));
        return res.status(429).json({
          error: `Забагато спроб входу для цього логіна. Спробуйте через ${Math.ceil(userRate.retryAfterSec / 60)} хв.`,
        });
      }

      const supabaseAdmin = getSupabaseAdmin();
      const sessionSecret = getSessionSecret();
      if (!supabaseAdmin || !sessionSecret) {
        return res.status(503).json({
          error:
            'Серверну авторизацію ще не налаштовано: додайте SUPABASE_SERVICE_ROLE_KEY у налаштування середовища.',
        });
      }

      const { data: account, error: lookupErr } = await supabaseAdmin
        .from('student_accounts')
        .select('id, username, display_name, password_hash, failed_attempts, locked_until')
        .eq('username', username)
        .maybeSingle();

      if (lookupErr) {
        console.error('Login lookup error:', lookupErr);
        return res.status(500).json({ error: mapSupabaseSchemaError(lookupErr) });
      }

      if (!account) {
        await verifyPassword(password, DUMMY_PASSWORD_HASH);
        return res.status(401).json({ error: 'Невірний логін або пароль.' });
      }

      if (account.locked_until) {
        const lockedUntilMs = Date.parse(String(account.locked_until));
        if (Number.isFinite(lockedUntilMs) && lockedUntilMs > Date.now()) {
          const minsLeft = Math.max(1, Math.ceil((lockedUntilMs - Date.now()) / 60000));
          return res.status(429).json({
            error: `Акаунт тимчасово заблоковано через 5 невдалих спроб. Спробуйте через ${minsLeft} хв.`,
          });
        }
      }

      const isValid = await verifyPassword(password, String(account.password_hash || ''));
      if (!isValid) {
        const previousFailed =
          account.locked_until && Date.parse(String(account.locked_until)) <= Date.now()
            ? 0
            : Number(account.failed_attempts) || 0;
        const nextFailed = previousFailed + 1;
        const lockUntil =
          nextFailed >= 5 ? new Date(Date.now() + 10 * 60 * 1000).toISOString() : null;
        await supabaseAdmin
          .from('student_accounts')
          .update({
            failed_attempts: nextFailed,
            locked_until: lockUntil,
          })
          .eq('id', account.id);

        return res.status(401).json({ error: 'Невірний логін або пароль.' });
      }

      await supabaseAdmin
        .from('student_accounts')
        .update({
          failed_attempts: 0,
          locked_until: null,
          last_login_at: new Date().toISOString(),
        })
        .eq('id', account.id);

      const token = await createServerSession(
        supabaseAdmin,
        account.id,
        account.username,
        sessionSecret,
      );
      setSessionCookie(req, res, token);

      return res.json({
        user: {
          id: account.id,
          username: account.username,
          displayName: account.display_name || account.username,
        },
      });
    } catch (err) {
      console.error('Login error:', err);
      return res.status(500).json({ error: 'Внутрішня помилка сервера під час входу.' });
    }
  });

  app.post('/api/auth/logout', async (req, res) => {
    if (!verifyCsrfRequest(req)) {
      return res.status(403).json({ error: 'Запит відхилено перевіркою безпеки.' });
    }

    const supabaseAdmin = getSupabaseAdmin();
    const sessionSecret = getSessionSecret();
    if (supabaseAdmin && sessionSecret) {
      await revokeServerSession(req, supabaseAdmin, sessionSecret).catch(() => {});
    }

    clearSessionCookie(req, res);
    return res.json({ ok: true });
  });

  app.get('/api/auth/me', async (req, res) => {
    try {
      const supabaseAdmin = getSupabaseAdmin();
      const sessionSecret = getSessionSecret();
      if (!supabaseAdmin || !sessionSecret) {
        return res.json({ user: null });
      }

      const session = await resolveActiveSession(req, supabaseAdmin, sessionSecret);
      if (!session) {
        return res.json({ user: null });
      }

      const { data: account, error } = await supabaseAdmin
        .from('student_accounts')
        .select('id, username, display_name')
        .eq('id', session.userId)
        .maybeSingle();

      if (error) {
        console.error('Auth me lookup error:', error);
        return res.status(500).json({ error: mapSupabaseSchemaError(error) });
      }

      if (!account) {
        clearSessionCookie(req, res);
        return res.json({ user: null });
      }

      return res.json({
        user: {
          id: account.id,
          username: account.username,
          displayName: account.display_name || account.username,
        },
      });
    } catch (err) {
      console.error('Auth me error:', err);
      return res.json({ user: null });
    }
  });

  app.get('/api/progress', async (req, res) => {
    try {
      const supabaseAdmin = getSupabaseAdmin();
      const sessionSecret = getSessionSecret();
      if (!supabaseAdmin || !sessionSecret) {
        return res.status(503).json({
          error:
            'Серверну базу даних не налаштовано: додайте SUPABASE_SERVICE_ROLE_KEY.',
        });
      }

      const session = await resolveActiveSession(req, supabaseAdmin, sessionSecret);
      if (!session) {
        return res.status(401).json({ error: 'Потрібна авторизація або сесія завершилась.' });
      }

      const [{ data: account }, { data: row, error }] = await Promise.all([
        supabaseAdmin
          .from('student_accounts')
          .select('display_name, username')
          .eq('id', session.userId)
          .maybeSingle(),
        supabaseAdmin
          .from('learning_progress')
          .select('*')
          .eq('user_id', session.userId)
          .maybeSingle(),
      ]);

      if (error) {
        console.error('Progress get error:', error);
        return res.status(500).json({ error: mapSupabaseSchemaError(error) });
      }

      const fallbackName = account?.display_name || account?.username || 'Абітурієнт';
      const rawQuizResults =
        row?.quiz_results && typeof row.quiz_results === 'object'
          ? (row.quiz_results as Record<string, unknown>)
          : {};
      const remoteV2 =
        rawQuizResults.verhist_v2 && typeof rawQuizResults.verhist_v2 === 'object'
          ? (rawQuizResults.verhist_v2 as Record<string, unknown>)
          : {};

      const combinedCompleted = normalizeCompletedLessons([
        ...(Array.isArray(row?.completed_lessons) ? row.completed_lessons : []),
        ...(Array.isArray(remoteV2.completedLessons) ? remoteV2.completedLessons : []),
      ]);

      const progress = sanitizeServerProfile(
        {
          ...remoteV2,
          completedLessons: combinedCompleted,
        },
        fallbackName,
      );

      return res.json({
        progress,
        meta: {
          points: Number(row?.points) || 0,
          streak: Number(row?.streak) || 0,
          lastStudyDate: row?.last_study_date ?? null,
        },
      });
    } catch (err) {
      console.error('Progress GET error:', err);
      return res.status(500).json({ error: 'Не вдалося завантажити навчальний прогрес.' });
    }
  });

  app.put('/api/progress', async (req, res) => {
    try {
      if (!verifyCsrfRequest(req)) {
        return res.status(403).json({ error: 'Запит відхилено перевіркою безпеки.' });
      }

      const supabaseAdmin = getSupabaseAdmin();
      const sessionSecret = getSessionSecret();
      if (!supabaseAdmin || !sessionSecret) {
        return res.status(503).json({
          error:
            'Серверну базу даних не налаштовано: додайте SUPABASE_SERVICE_ROLE_KEY.',
        });
      }

      const session = await resolveActiveSession(req, supabaseAdmin, sessionSecret);
      if (!session) {
        return res.status(401).json({ error: 'Потрібна авторизація або сесія завершилась.' });
      }

      const incomingProfile = req.body?.profile;
      if (!incomingProfile || typeof incomingProfile !== 'object') {
        return res.status(400).json({ error: 'Некоректний формат прогресу.' });
      }

      const [{ data: account }, { data: existingRow }] = await Promise.all([
        supabaseAdmin
          .from('student_accounts')
          .select('display_name, username')
          .eq('id', session.userId)
          .maybeSingle(),
        supabaseAdmin
          .from('learning_progress')
          .select('points, streak, last_study_date, quiz_results')
          .eq('user_id', session.userId)
          .maybeSingle(),
      ]);

      const fallbackName = account?.display_name || account?.username || 'Абітурієнт';
      const sanitized = sanitizeServerProfile(incomingProfile, fallbackName);
      const completedLessons = Array.isArray(sanitized.completedLessons)
        ? (sanitized.completedLessons as string[])
        : [];
      const attempts = Array.isArray(sanitized.attempts)
        ? (sanitized.attempts as Array<{ score?: number }>)
        : [];

      const todayStr = new Date().toISOString().slice(0, 10);
      const computedPoints = Math.max(
        Number(existingRow?.points) || 0,
        completedLessons.length * 10 +
          attempts.reduce((acc, a) => acc + (Number(a.score) || 0), 0),
      );
      const nextStreak = computeNextStreak(
        Number(existingRow?.streak) || 0,
        existingRow?.last_study_date,
        todayStr,
      );

      const existingQuizResults =
        existingRow?.quiz_results && typeof existingRow.quiz_results === 'object'
          ? (existingRow.quiz_results as Record<string, unknown>)
          : {};

      const { error: upsertErr } = await supabaseAdmin.from('learning_progress').upsert(
        {
          user_id: session.userId,
          completed_lessons: completedLessons,
          points: computedPoints,
          streak: nextStreak,
          last_study_date: todayStr,
          quiz_results: {
            ...existingQuizResults,
            verhist_v2: sanitized,
          },
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      );

      if (upsertErr) {
        console.error('Progress PUT error:', upsertErr);
        return res.status(500).json({ error: mapSupabaseSchemaError(upsertErr) });
      }

      if (
        typeof sanitized.name === 'string' &&
        sanitized.name.trim() &&
        sanitized.name !== account?.display_name
      ) {
        await supabaseAdmin
          .from('student_accounts')
          .update({ display_name: sanitized.name.trim().slice(0, 60) })
          .eq('id', session.userId);
      }

      return res.json({ ok: true, points: computedPoints, streak: nextStreak });
    } catch (err) {
      console.error('Progress PUT error:', err);
      return res.status(500).json({ error: 'Не вдалося зберегти навчальний прогрес.' });
    }
  });

  app.post('/api/ai/chat', async (req, res) => {
    try {
      const { message, history, context } = req.body ?? {};
      if (!message || typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'Будь ласка, введіть запитання.' });
      }

      if (!ai) {
        return res.status(503).json({
          error: 'ШІ-сервіс тимчасово недоступний: не налаштовано ключ GEMINI_API_KEY на сервері.',
        });
      }

      const contents = buildChatContents(message, history, context);
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
        },
      });

      const reply = response.text?.trim();
      if (!reply) {
        return res.status(502).json({ error: 'ШІ повернув порожню відповідь. Спробуйте переформулювати запитання.' });
      }

      return res.json({ reply });
    } catch (err: unknown) {
      console.error('Gemini API error:', (err as { message?: string })?.message || err);
      const mapped = getGeminiErrorInfo(err);
      return res.status(mapped.status).json({ error: mapped.message });
    }
  });

  app.post('/api/ai/chat/stream', async (req, res) => {
    const { message, history, context } = req.body ?? {};
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Будь ласка, введіть запитання.' });
    }

    if (!ai) {
      return res.status(503).json({
        error: 'Gemini бот тимчасово недоступний: не налаштовано ключ GEMINI_API_KEY на сервері.',
      });
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const contents = buildChatContents(message, history, context);
      const stream = await ai.models.generateContentStream({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
        },
      });

      let emittedAny = false;
      for await (const chunk of stream) {
        const delta = chunk.text;
        if (delta) {
          emittedAny = true;
          writeEvent({ delta });
        }
      }

      if (!emittedAny) {
        writeEvent({ error: 'Gemini бот повернув порожню відповідь. Спробуйте уточнити запит.' });
      } else {
        writeEvent({ done: true });
      }
      return res.end();
    } catch (err: unknown) {
      console.error('Gemini stream error:', (err as { message?: string })?.message || err);
      const mapped = getGeminiErrorInfo(err);
      writeEvent({ error: mapped.message });
      return res.end();
    }
  });

  app.post('/api/ai/tts', async (req, res) => {
    try {
      const { text, voiceName, cacheKey } = req.body ?? {};
      if (!text || typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'Не передано текст для озвучення лекції.' });
      }

      if (!ttsAi) {
        return res.status(503).json({
          error: 'Озвучення Gemini тимчасово недоступне: не налаштовано ключ GEMINI_API_KEY на сервері.',
        });
      }

      const safeVoice =
        typeof voiceName === 'string' && ALLOWED_TTS_VOICES.has(voiceName) ? voiceName : 'Kore';
      const safeText = text.trim().slice(0, 4500);
      const effectiveCacheKey =
        typeof cacheKey === 'string' && cacheKey.trim()
          ? `${cacheKey.trim().slice(0, 120)}:${safeVoice}`
          : null;

      if (effectiveCacheKey && ttsWavCache.has(effectiveCacheKey)) {
        const cachedBuffer = ttsWavCache.get(effectiveCacheKey)!;
        // Refresh insertion order for LRU behavior
        ttsWavCache.delete(effectiveCacheKey);
        ttsWavCache.set(effectiveCacheKey, cachedBuffer);
        res.setHeader('Content-Type', 'audio/wav');
        res.setHeader('Cache-Control', 'public, max-age=86400');
        return res.send(cachedBuffer);
      }

      const response = await ttsAi.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: safeText,
                speechMetadata: {
                  style:
                    'Warm, articulate, engaging Ukrainian history lecturer explaining concepts clearly for high school students',
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: safeVoice },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (!base64Audio) {
        return res.status(502).json({
          error: 'Модель озвучення не повернула аудіодані. Спробуйте ще раз або оберіть іншу частину лекції.',
        });
      }

      const wavBuffer = Buffer.from(base64Audio, 'base64');

      if (effectiveCacheKey) {
        if (ttsWavCache.size >= MAX_TTS_CACHE_ENTRIES) {
          const oldestKey = ttsWavCache.keys().next().value;
          if (oldestKey) ttsWavCache.delete(oldestKey);
        }
        ttsWavCache.set(effectiveCacheKey, wavBuffer);
      }

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.send(wavBuffer);
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      console.error('Gemini TTS error:', errorObj?.message || err);

      if (errorObj?.status === 429) {
        return res.status(429).json({
          error: 'Перевищено ліміт запитів на генерацію аудіо. Зачекайте кілька секунд і спробуйте знову.',
        });
      }
      if (errorObj?.status === 403 || errorObj?.status === 401) {
        return res.status(403).json({
          error: 'Помилка доступу Gemini TTS. Перевірте налаштування ключа GEMINI_API_KEY.',
        });
      }
      return res.status(500).json({
        error: 'Не вдалося синтезувати звукову лекцію. Спробуйте ще раз або скористайтеся офлайн-озвученням пристрою.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`VerHist server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
