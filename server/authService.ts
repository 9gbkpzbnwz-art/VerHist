import crypto from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { IncomingMessage, ServerResponse } from 'node:http';

const DEFAULT_SUPABASE_URL = 'https://zxmargbhuqaukzouxzuo.supabase.co';
const SESSION_COOKIE_NAME = 'vh_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const USERNAME_REGEX = /^[a-z0-9][a-z0-9._-]{2,31}$/;

// Dummy hash used to equalize response timing when username does not exist
export const DUMMY_PASSWORD_HASH =
  'scrypt$000102030405060708090a0b0c0d0e0f$000102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f202122232425262728292a2b2c2d2e2f303132333435363738393a3b3c3d3e3f';

// Dev-only single-process fallback; production strictly requires AUTH_SESSION_SECRET >= 32 chars
const DEV_EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

export function getSessionSecret(): string | null {
  const envSecret = (process.env.AUTH_SESSION_SECRET || '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim();
  if (envSecret.length >= 32) return envSecret;
  if (process.env.NODE_ENV !== 'production') {
    return DEV_EPHEMERAL_SESSION_SECRET;
  }
  return null;
}

function cleanEnvValue(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim();
}

function getSupabaseUrl(): string {
  const raw = cleanEnvValue(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '');
  if (/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(raw)) {
    return raw.replace(/\/$/, '');
  }
  return DEFAULT_SUPABASE_URL;
}

function fetchWithTimeout(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5500);
  if (init.signal) {
    if (init.signal.aborted) {
      controller.abort();
    } else {
      init.signal.addEventListener('abort', () => controller.abort(), { once: true });
    }
  }
  return fetch(input, { ...init, signal: controller.signal }).finally(() => {
    clearTimeout(timeoutId);
  });
}

let cachedAdminClient: { key: string; url: string; client: SupabaseClient } | null = null;

export function getSupabaseAdmin(): SupabaseClient | null {
  const serviceRoleKey = cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY || '');
  if (!serviceRoleKey) return null;

  const targetUrl = getSupabaseUrl();
  if (
    cachedAdminClient &&
    cachedAdminClient.key === serviceRoleKey &&
    cachedAdminClient.url === targetUrl
  ) {
    return cachedAdminClient.client;
  }

  const client = createClient(targetUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      fetch: fetchWithTimeout,
    },
  });
  cachedAdminClient = { key: serviceRoleKey, url: targetUrl, client };
  return client;
}

export function normalizeUsername(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().toLowerCase() : '';
}

export function validateUsername(username: string): string | null {
  if (!username) return 'Вкажи логін.';
  if (username.length < 3 || username.length > 32) {
    return 'Логін має містити від 3 до 32 символів.';
  }
  if (!USERNAME_REGEX.test(username)) {
    return 'Логін може містити лише латинські літери, цифри, крапку, підкреслення або дефіс.';
  }
  return null;
}

export function validatePassword(password: unknown): string | null {
  if (typeof password !== 'string' || password.length < 6) {
    return 'Пароль має містити щонайменше 6 символів.';
  }
  if (password.length > 128) {
    return 'Пароль занадто довгий (максимум 128 символів).';
  }
  return null;
}

// Scrypt password hashing: "scrypt$<saltHex>$<derivedHex>"
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.randomBytes(16);
  const derived = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });
  return `scrypt$${salt.toString('hex')}$${derived.toString('hex')}`;
}

export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const parts = String(storedHash || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;

  const salt = Buffer.from(parts[1], 'hex');
  const expected = Buffer.from(parts[2], 'hex');
  if (salt.length < 8 || expected.length !== 64) return false;

  const derived = await new Promise<Buffer>((resolve, reject) => {
    crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, key) => {
      if (err) reject(err);
      else resolve(key);
    });
  });

  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export interface SessionPayload {
  jti: string;
  userId: string;
  username: string;
  exp: number;
}

export function signSessionToken(
  sessionId: string,
  userId: string,
  username: string,
  secret: string,
): string {
  const payload: SessionPayload = {
    jti: sessionId,
    userId,
    username,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

export function verifySessionToken(
  token: string | undefined | null,
  secret: string | null,
): SessionPayload | null {
  if (!token || typeof token !== 'string' || !secret) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', secret)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8'),
    ) as Partial<SessionPayload>;
    if (
      typeof parsed.jti !== 'string' ||
      typeof parsed.userId !== 'string' ||
      typeof parsed.username !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (parsed.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    return {
      jti: parsed.jti,
      userId: parsed.userId,
      username: parsed.username,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

export async function createServerSession(
  supabaseAdmin: SupabaseClient,
  userId: string,
  username: string,
  secret: string,
): Promise<string> {
  const sessionId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();

  const { error } = await supabaseAdmin.from('student_sessions').insert({
    id: sessionId,
    user_id: userId,
    expires_at: expiresAt,
  });

  if (error) {
    throw error;
  }

  return signSessionToken(sessionId, userId, username, secret);
}

export async function resolveActiveSession(
  req: IncomingMessage,
  supabaseAdmin: SupabaseClient,
  secret: string | null,
): Promise<SessionPayload | null> {
  const cookies = parseCookieHeader(req.headers.cookie);
  const parsed = verifySessionToken(cookies[SESSION_COOKIE_NAME], secret);
  if (!parsed) return null;

  const { data: sessionRow, error } = await supabaseAdmin
    .from('student_sessions')
    .select('id, user_id, expires_at, revoked_at')
    .eq('id', parsed.jti)
    .eq('user_id', parsed.userId)
    .maybeSingle();

  if (error || !sessionRow) return null;
  if (sessionRow.revoked_at) return null;

  const expiresMs = Date.parse(String(sessionRow.expires_at));
  if (!Number.isFinite(expiresMs) || expiresMs <= Date.now()) return null;

  return parsed;
}

export async function revokeServerSession(
  req: IncomingMessage,
  supabaseAdmin: SupabaseClient,
  secret: string | null,
): Promise<void> {
  const cookies = parseCookieHeader(req.headers.cookie);
  const parsed = verifySessionToken(cookies[SESSION_COOKIE_NAME], secret);
  if (!parsed) return;

  await supabaseAdmin
    .from('student_sessions')
    .update({ revoked_at: new Date().toISOString() })
    .eq('id', parsed.jti)
    .eq('user_id', parsed.userId);
}

function isHttpsRequest(req: IncomingMessage): boolean {
  const protoHeader = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  if (protoHeader === 'https') return true;
  const socket = req.socket as { encrypted?: boolean } | undefined;
  return Boolean(socket?.encrypted);
}

export function setSessionCookie(
  req: IncomingMessage,
  res: ServerResponse,
  token: string,
): void {
  const secure = isHttpsRequest(req);
  const attrs = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${SESSION_TTL_SECONDS}`,
    secure ? 'Secure' : '',
    secure ? 'SameSite=None' : 'SameSite=Lax',
    secure ? 'Partitioned' : '',
  ].filter(Boolean);
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export function clearSessionCookie(req: IncomingMessage, res: ServerResponse): void {
  const secure = isHttpsRequest(req);
  const attrs = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    secure ? 'Secure' : '',
    secure ? 'SameSite=None' : 'SameSite=Lax',
    secure ? 'Partitioned' : '',
  ].filter(Boolean);
  res.setHeader('Set-Cookie', attrs.join('; '));
}

export function verifyCsrfRequest(req: IncomingMessage): boolean {
  const origin = String(req.headers.origin || '').trim();
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || '').trim();

  // If Origin is present, it must strictly match Host even if X-Requested-With is set
  if (origin) {
    if (!host) return false;
    try {
      if (new URL(origin).host !== host) return false;
    } catch {
      return false;
    }
  }

  const xRequestedWith = String(req.headers['x-requested-with'] || '');
  return xRequestedWith === 'VerHist' || Boolean(origin && host);
}

// Sliding-window rate limiter to protect registration & login against automated abuse
const rateWindows = new Map<string, number[]>();

export function checkRateLimit(
  bucketKey: string,
  maxAttempts: number,
  windowMs: number,
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const existing = (rateWindows.get(bucketKey) || []).filter((ts) => ts > cutoff);

  if (existing.length >= maxAttempts) {
    const oldest = existing[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateWindows.set(bucketKey, existing);
    return { allowed: false, retryAfterSec };
  }

  existing.push(now);
  rateWindows.set(bucketKey, existing);
  if (rateWindows.size > 2000) {
    const firstKey = rateWindows.keys().next().value;
    if (firstKey) rateWindows.delete(firstKey);
  }
  return { allowed: true, retryAfterSec: 0 };
}

export function getClientIp(req: IncomingMessage): string {
  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  return forwarded || req.socket?.remoteAddress || 'unknown';
}

export function mapSupabaseSchemaError(err: {
  code?: string;
  message?: string;
  details?: string;
  status?: number;
} | null): string {
  const msg = String(err?.message || '').toLowerCase();
  const details = String(err?.details || '').toLowerCase();
  const status = Number(err?.status || 0);

  if (
    (msg.includes('student_accounts') || msg.includes('student_sessions')) &&
    (msg.includes('does not exist') || msg.includes('schema cache') || err?.code === '42P01')
  ) {
    return 'У базі Supabase ще не застосовано міграцію авторизації. Виконайте supabase/migrations/001_login_auth_rls.sql у Supabase SQL Editor.';
  }
  if (err?.code === '23505' || msg.includes('duplicate key')) {
    return 'Цей логін уже зайнятий. Оберіть інший логін.';
  }
  if (
    status === 401 ||
    status === 403 ||
    msg.includes('invalid api key') ||
    msg.includes('invalid jwt') ||
    msg.includes('not allowed')
  ) {
    return 'Недійсний ключ SUPABASE_SERVICE_ROLE_KEY або він не відповідає вказаному SUPABASE_URL.';
  }
  if (
    msg.includes('fetch failed') ||
    msg.includes('abort') ||
    msg.includes('timeout') ||
    details.includes('fetch failed') ||
    details.includes('enotfound') ||
    status === 502 ||
    status === 503 ||
    status === 504
  ) {
    return 'Не вдалося підключитися до бази Supabase. Перевірте SUPABASE_URL: потрібен Project URL виду https://xxxxxxxxxxxx.supabase.co із Supabase → Settings → Data API.';
  }
  return 'Не вдалося звернутися до бази даних Supabase. Спробуйте ще раз.';
}

export function normalizeCompletedLessons(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out = new Set<string>();
  for (const item of raw) {
    const str = String(item || '').trim().slice(0, 80);
    if (!str) continue;
    if (str.startsWith('ua-topic-')) {
      out.add(`topic-${str.slice(9)}`);
    } else {
      out.add(str);
    }
    if (out.size >= 200) break;
  }
  return Array.from(out);
}

export function sanitizeServerProfile(rawInput: unknown, fallbackName = 'Абітурієнт'): Record<string, unknown> {
  const raw = rawInput && typeof rawInput === 'object' ? (rawInput as Record<string, unknown>) : {};

  const completedLessons = normalizeCompletedLessons(raw.completedLessons);

  const rawScores = raw.lessonScores && typeof raw.lessonScores === 'object'
    ? (raw.lessonScores as Record<string, unknown>)
    : {};
  const lessonScores: Record<string, { best: number; total: number; attempts: number; lastUpdated: string }> = {};
  for (const [key, val] of Object.entries(rawScores).slice(0, 120)) {
    if (!val || typeof val !== 'object') continue;
    const v = val as Record<string, unknown>;
    const total = Math.max(1, Math.min(200, Math.round(Number(v.total) || 1)));
    const best = Math.max(0, Math.min(total, Math.round(Number(v.best) || 0)));
    const attempts = Math.max(1, Math.min(10000, Math.round(Number(v.attempts) || 1)));
    const lastUpdated = typeof v.lastUpdated === 'string' ? v.lastUpdated.slice(0, 40) : new Date().toISOString();
    lessonScores[String(key).slice(0, 80)] = { best, total, attempts, lastUpdated };
  }

  const attempts = Array.isArray(raw.attempts)
    ? raw.attempts
        .slice(0, 60)
        .filter((a) => a && typeof a === 'object')
        .map((item) => {
          const a = item as Record<string, unknown>;
          const total = Math.max(1, Math.min(200, Math.round(Number(a.total) || 1)));
          const score = Math.max(0, Math.min(total, Math.round(Number(a.score) || 0)));
          const mode =
            a.mode === 'nmt' || a.mode === 'diagnostic' || a.mode === 'atlas'
              ? a.mode
              : 'lesson';
          const out: Record<string, unknown> = {
            id: String(a.id || '').slice(0, 80),
            mode,
            title: String(a.title || 'Тест').slice(0, 140),
            score,
            total,
            completedAt: typeof a.completedAt === 'string' ? a.completedAt.slice(0, 40) : new Date().toISOString(),
          };
          if (typeof a.lessonId === 'string' && a.lessonId) {
            out.lessonId = a.lessonId.slice(0, 80);
          }
          if (typeof a.nmtScaleScore === 'number' && Number.isFinite(a.nmtScaleScore)) {
            out.nmtScaleScore = Math.max(0, Math.min(200, Math.round(a.nmtScaleScore)));
          }
          if (a.eraBreakdown && typeof a.eraBreakdown === 'object') {
            const eb: Record<string, { correct: number; total: number }> = {};
            for (const [eid, stat] of Object.entries(a.eraBreakdown as Record<string, unknown>).slice(0, 12)) {
              if (stat && typeof stat === 'object') {
                const s = stat as Record<string, unknown>;
                eb[String(eid).slice(0, 12)] = {
                  correct: Math.max(0, Math.min(200, Math.round(Number(s.correct) || 0))),
                  total: Math.max(0, Math.min(200, Math.round(Number(s.total) || 0))),
                };
              }
            }
            out.eraBreakdown = eb;
          }
          return out;
        })
        .filter((a) => Boolean(a.id))
    : [];

  const stringList = (val: unknown, max = 300): string[] =>
    Array.isArray(val)
      ? Array.from(new Set(val.slice(0, max).map((x) => String(x || '').trim().slice(0, 80)).filter(Boolean)))
      : [];

  const studyDates = Array.isArray(raw.studyDates)
    ? Array.from(
        new Set(
          raw.studyDates
            .slice(-200)
            .map((d) => String(d || '').trim())
            .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)),
        ),
      ).sort()
    : [];

  const activityLog = Array.isArray(raw.activityLog)
    ? raw.activityLog
        .slice(0, 50)
        .filter((item) => item && typeof item === 'object')
        .map((item) => {
          const it = item as Record<string, unknown>;
          const type =
            it.type === 'quiz' || it.type === 'atlas' || it.type === 'mnemonic' || it.type === 'game'
              ? it.type
              : 'lesson';
          return {
            id: String(it.id || '').slice(0, 80),
            type,
            title: String(it.title || '').slice(0, 160),
            detail: typeof it.detail === 'string' ? it.detail.slice(0, 120) : undefined,
            at: typeof it.at === 'string' ? it.at.slice(0, 40) : new Date().toISOString(),
          };
        })
        .filter((it) => Boolean(it.id && it.title))
    : [];

  const rawGameStats = raw.gameStats && typeof raw.gameStats === 'object'
    ? (raw.gameStats as Record<string, unknown>)
    : null;

  const cleanName = typeof raw.name === 'string' && raw.name.trim()
    ? raw.name.trim().slice(0, 60)
    : fallbackName;

  const goalNum = Number(raw.goalScore);
  const goalScore = Number.isFinite(goalNum) ? Math.max(100, Math.min(200, Math.round(goalNum))) : 185;

  const result: Record<string, unknown> = {
    name: cleanName,
    avatarId: typeof raw.avatarId === 'string' && raw.avatarId.trim() ? raw.avatarId.trim().slice(0, 40) : 'shevchenko',
    goalScore,
    completedLessons,
    lessonScores,
    attempts,
    masteredMnemonics: stringList(raw.masteredMnemonics, 400),
    seenDiagnosticIds: stringList(raw.seenDiagnosticIds, 400),
    favoriteQuoteIds: stringList(raw.favoriteQuoteIds, 200),
    favoriteUniversityIds: stringList(raw.favoriteUniversityIds, 100),
    favoriteLibraryIds: stringList(raw.favoriteLibraryIds, 300),
    atlasCompletedIds: stringList(raw.atlasCompletedIds, 200),
    studyDates,
    activityLog,
    theme: raw.theme === 'light' ? 'light' : 'dark',
  };

  if (raw.atlasQuizBest && typeof raw.atlasQuizBest === 'object') {
    const aqb = raw.atlasQuizBest as Record<string, unknown>;
    const total = Math.max(1, Math.min(200, Math.round(Number(aqb.total) || 1)));
    const score = Math.max(0, Math.min(total, Math.round(Number(aqb.score) || 0)));
    result.atlasQuizBest = {
      score,
      total,
      lastUpdated: typeof aqb.lastUpdated === 'string' ? aqb.lastUpdated.slice(0, 40) : new Date().toISOString(),
    };
  }

  if (raw.latestMood && typeof raw.latestMood === 'object') {
    const lm = raw.latestMood as Record<string, unknown>;
    if (typeof lm.moodId === 'string' && lm.moodId) {
      result.latestMood = {
        moodId: lm.moodId.slice(0, 40),
        date: typeof lm.date === 'string' ? lm.date.slice(0, 40) : new Date().toISOString(),
      };
    }
  }

  if (raw.careerResult && typeof raw.careerResult === 'object') {
    const cr = raw.careerResult as Record<string, unknown>;
    if (typeof cr.topDimension === 'string' && Array.isArray(cr.topProfessionIds)) {
      result.careerResult = cr;
    }
  }

  if (rawGameStats) {
    result.gameStats = {
      bestTimelineScore: Math.max(0, Math.round(Number(rawGameStats.bestTimelineScore) || 0)),
      bestTimelineStreak: Math.max(0, Math.round(Number(rawGameStats.bestTimelineStreak) || 0)),
      bestPairsScore: Math.max(0, Math.round(Number(rawGameStats.bestPairsScore) || 0)),
      bestBlitzScore: Math.max(0, Math.round(Number(rawGameStats.bestBlitzScore) || 0)),
      gamesPlayed: Math.max(0, Math.round(Number(rawGameStats.gamesPlayed) || 0)),
    };
  }

  return result;
}

export function computeNextStreak(prevStreak: number, lastStudyDate: string | null | undefined, todayStr: string): number {
  const safePrev = Math.max(0, Math.round(Number(prevStreak) || 0));
  if (!lastStudyDate) return Math.max(1, safePrev);
  if (lastStudyDate === todayStr) return Math.max(1, safePrev);
  const prevMs = Date.parse(`${lastStudyDate}T00:00:00Z`);
  const todayMs = Date.parse(`${todayStr}T00:00:00Z`);
  if (Number.isFinite(prevMs) && Number.isFinite(todayMs) && todayMs - prevMs === 86400000) {
    return safePrev + 1;
  }
  return 1;
}
