import {
  buildClearSessionCookieHeader,
  getSessionSecret,
  getSupabaseAdmin,
  jsonResponse,
  mapSupabaseSchemaError,
  resolveActiveSession,
} from './lib/auth.mjs';

export default async function handler(req) {
  if (req.method !== 'GET') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const sessionSecret = getSessionSecret();
    if (!supabaseAdmin || !sessionSecret) {
      return jsonResponse({ user: null });
    }

    const session = await resolveActiveSession(req, supabaseAdmin, sessionSecret);
    if (!session) {
      return jsonResponse({ user: null });
    }

    const { data: account, error } = await supabaseAdmin
      .from('student_accounts')
      .select('id, username, display_name')
      .eq('id', session.userId)
      .maybeSingle();

    if (error) {
      return jsonResponse({ error: mapSupabaseSchemaError(error) }, 500);
    }

    if (!account) {
      return jsonResponse({ user: null }, 200, {
        'Set-Cookie': buildClearSessionCookieHeader(req),
      });
    }

    return jsonResponse({
      user: {
        id: account.id,
        username: account.username,
        displayName: account.display_name || account.username,
      },
    });
  } catch (err) {
    console.error('Netlify auth-me error:', err);
    return jsonResponse({ user: null });
  }
}
