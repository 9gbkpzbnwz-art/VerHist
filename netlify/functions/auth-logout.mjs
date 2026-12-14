import {
  buildClearSessionCookieHeader,
  getSessionSecret,
  getSupabaseAdmin,
  jsonResponse,
  revokeServerSession,
  verifyWebCsrfRequest,
} from './lib/auth.mjs';

export default async function handler(req) {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  if (!verifyWebCsrfRequest(req)) {
    return jsonResponse({ error: 'Запит відхилено перевіркою безпеки.' }, 403);
  }

  const supabaseAdmin = getSupabaseAdmin();
  const sessionSecret = getSessionSecret();
  if (supabaseAdmin && sessionSecret) {
    await revokeServerSession(req, supabaseAdmin, sessionSecret).catch(() => {});
  }

  return jsonResponse({ ok: true }, 200, {
    'Set-Cookie': buildClearSessionCookieHeader(req),
  });
}
