import crypto from 'node:crypto';
import {
  buildSetSessionCookieHeader,
  checkRateLimit,
  createServerSession,
  getSessionSecret,
  getSupabaseAdmin,
  getWebClientIp,
  hashPassword,
  jsonResponse,
  mapSupabaseSchemaError,
  normalizeUsername,
  sanitizeServerProfile,
  validatePassword,
  validateUsername,
  verifyWebCsrfRequest,
} from './lib/auth.mjs';

export default async function handler(req) {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }
  if (!verifyWebCsrfRequest(req)) {
    return jsonResponse({ error: 'Запит відхилено перевіркою безпеки.' }, 403);
  }

  try {
    const ip = getWebClientIp(req);
    const rate = checkRateLimit(`reg:ip:${ip}`, 8, 15 * 60 * 1000);
    if (!rate.allowed) {
      return jsonResponse(
        {
          error: `Забагато спроб реєстрації. Спробуйте ще раз через ${Math.ceil(rate.retryAfterSec / 60)} хв.`,
        },
        429,
        { 'Retry-After': String(rate.retryAfterSec) },
      );
    }

    const body = await req.json();
    const {
      username: rawUsername,
      password,
      confirmPassword,
      displayName: rawDisplayName,
      website,
      formStartedAt,
      initialProfile,
    } = body || {};

    if (typeof website === 'string' && website.trim().length > 0) {
      return jsonResponse({ error: 'Реєстрацію відхилено системою захисту.' }, 400);
    }
    if (
      typeof formStartedAt === 'number' &&
      Number.isFinite(formStartedAt) &&
      Date.now() - formStartedAt < 800
    ) {
      return jsonResponse(
        { error: 'Занадто швидке надсилання форми. Перевірте дані й спробуйте ще раз.' },
        400,
      );
    }

    const username = normalizeUsername(rawUsername);
    const usernameErr = validateUsername(username);
    if (usernameErr) {
      return jsonResponse({ error: usernameErr }, 400);
    }

    const passwordErr = validatePassword(password);
    if (passwordErr) {
      return jsonResponse({ error: passwordErr }, 400);
    }

    if (password !== confirmPassword) {
      return jsonResponse({ error: 'Паролі не збігаються.' }, 400);
    }

    const supabaseAdmin = getSupabaseAdmin();
    const sessionSecret = getSessionSecret();
    if (!supabaseAdmin || !sessionSecret) {
      return jsonResponse(
        {
          error:
            'Серверну авторизацію не налаштовано: перевірте SUPABASE_SERVICE_ROLE_KEY та AUTH_SESSION_SECRET (мін. 32 символи).',
        },
        503,
      );
    }

    const { data: existing, error: checkErr } = await supabaseAdmin
      .from('student_accounts')
      .select('id')
      .eq('username', username)
      .maybeSingle();

    if (checkErr) {
      return jsonResponse({ error: mapSupabaseSchemaError(checkErr) }, 500);
    }

    if (existing) {
      return jsonResponse(
        { error: 'Цей логін уже зайнятий. Оберіть інший унікальний логін.' },
        409,
      );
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
      console.error('Netlify auth createUser error:', authCreateErr);
      return jsonResponse(
        {
          error: authCreateErr
            ? mapSupabaseSchemaError(authCreateErr)
            : 'Не вдалося створити акаунт у Supabase. Спробуйте ще раз.',
        },
        500,
      );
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
      await supabaseAdmin.auth.admin.deleteUser(userId).catch(() => {});
      const status = insertAccErr.code === '23505' ? 409 : 500;
      return jsonResponse({ error: mapSupabaseSchemaError(insertAccErr) }, status);
    }

    const sanitizedProfile = sanitizeServerProfile(initialProfile, cleanDisplayName);
    sanitizedProfile.name = cleanDisplayName;
    const completedLessons = Array.isArray(sanitizedProfile.completedLessons)
      ? sanitizedProfile.completedLessons
      : [];
    const attempts = Array.isArray(sanitizedProfile.attempts) ? sanitizedProfile.attempts : [];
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
    return jsonResponse(
      {
        user: {
          id: userId,
          username,
          displayName: cleanDisplayName,
        },
      },
      201,
      { 'Set-Cookie': buildSetSessionCookieHeader(req, token) },
    );
  } catch (err) {
    console.error('Netlify auth-register error:', err);
    return jsonResponse({ error: 'Внутрішня помилка сервера під час реєстрації.' }, 500);
  }
}
