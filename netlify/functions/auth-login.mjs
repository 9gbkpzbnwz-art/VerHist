import {
  buildSetSessionCookieHeader,
  checkRateLimit,
  createServerSession,
  DUMMY_PASSWORD_HASH,
  getSessionSecret,
  getSupabaseAdmin,
  getWebClientIp,
  jsonResponse,
  mapSupabaseSchemaError,
  normalizeUsername,
  verifyPassword,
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
    const ipRate = checkRateLimit(`login:ip:${ip}`, 20, 15 * 60 * 1000);
    if (!ipRate.allowed) {
      return jsonResponse(
        {
          error: `Забагато спроб входу. Спробуйте знову через ${Math.ceil(ipRate.retryAfterSec / 60)} хв.`,
        },
        429,
        { 'Retry-After': String(ipRate.retryAfterSec) },
      );
    }

    const body = await req.json();
    const { username: rawUsername, password } = body || {};
    const username = normalizeUsername(rawUsername);
    if (!username || typeof password !== 'string' || !password) {
      return jsonResponse({ error: 'Вкажіть логін і пароль.' }, 400);
    }

    const userRate = checkRateLimit(`login:user:${username}`, 12, 15 * 60 * 1000);
    if (!userRate.allowed) {
      return jsonResponse(
        {
          error: `Забагато спроб входу для цього логіна. Спробуйте через ${Math.ceil(userRate.retryAfterSec / 60)} хв.`,
        },
        429,
        { 'Retry-After': String(userRate.retryAfterSec) },
      );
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

    const { data: account, error: lookupErr } = await supabaseAdmin
      .from('student_accounts')
      .select('id, username, display_name, password_hash, failed_attempts, locked_until')
      .eq('username', username)
      .maybeSingle();

    if (lookupErr) {
      return jsonResponse({ error: mapSupabaseSchemaError(lookupErr) }, 500);
    }

    if (!account) {
      await verifyPassword(password, DUMMY_PASSWORD_HASH);
      return jsonResponse({ error: 'Невірний логін або пароль.' }, 401);
    }

    if (account.locked_until) {
      const lockedUntilMs = Date.parse(String(account.locked_until));
      if (Number.isFinite(lockedUntilMs) && lockedUntilMs > Date.now()) {
        const minsLeft = Math.max(1, Math.ceil((lockedUntilMs - Date.now()) / 60000));
        return jsonResponse(
          {
            error: `Акаунт тимчасово заблоковано через 5 невдалих спроб. Спробуйте через ${minsLeft} хв.`,
          },
          429,
        );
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

      return jsonResponse({ error: 'Невірний логін або пароль.' }, 401);
    }

    await supabaseAdmin
      .from('student_accounts')
      .update({
        failed_attempts: 0,
        locked_until: null,
        last_login_at: new Date().toISOString(),
      })
      .eq('id', account.id);

    const token = await createServerSession(supabaseAdmin, account.id, account.username, sessionSecret);
    return jsonResponse(
      {
        user: {
          id: account.id,
          username: account.username,
          displayName: account.display_name || account.username,
        },
      },
      200,
      { 'Set-Cookie': buildSetSessionCookieHeader(req, token) },
    );
  } catch (err) {
    console.error('Netlify auth-login error:', err);
    return jsonResponse({ error: 'Внутрішня помилка сервера під час входу.' }, 500);
  }
}
