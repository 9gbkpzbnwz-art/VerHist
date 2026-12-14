import {
  computeNextStreak,
  getSessionSecret,
  getSupabaseAdmin,
  jsonResponse,
  mapSupabaseSchemaError,
  normalizeCompletedLessons,
  resolveActiveSession,
  sanitizeServerProfile,
  verifyWebCsrfRequest,
} from './lib/auth.mjs';

export default async function handler(req) {
  if (req.method !== 'GET' && req.method !== 'PUT') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    if (req.method === 'PUT' && !verifyWebCsrfRequest(req)) {
      return jsonResponse({ error: 'Запит відхилено перевіркою безпеки.' }, 403);
    }

    const supabaseAdmin = getSupabaseAdmin();
    const sessionSecret = getSessionSecret();
    if (!supabaseAdmin || !sessionSecret) {
      return jsonResponse(
        {
          error:
            'Серверну базу даних не налаштовано: перевірте SUPABASE_SERVICE_ROLE_KEY та AUTH_SESSION_SECRET.',
        },
        503,
      );
    }

    const session = await resolveActiveSession(req, supabaseAdmin, sessionSecret);
    if (!session) {
      return jsonResponse({ error: 'Потрібна авторизація або сесія завершилась.' }, 401);
    }

    if (req.method === 'GET') {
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
        return jsonResponse({ error: mapSupabaseSchemaError(error) }, 500);
      }

      const fallbackName = account?.display_name || account?.username || 'Абітурієнт';
      const rawQuizResults =
        row?.quiz_results && typeof row.quiz_results === 'object' ? row.quiz_results : {};
      const remoteV2 =
        rawQuizResults.verhist_v2 && typeof rawQuizResults.verhist_v2 === 'object'
          ? rawQuizResults.verhist_v2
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

      return jsonResponse({
        progress,
        meta: {
          points: Number(row?.points) || 0,
          streak: Number(row?.streak) || 0,
          lastStudyDate: row?.last_study_date ?? null,
        },
      });
    }

    const body = await req.json();
    const incomingProfile = body?.profile;
    if (!incomingProfile || typeof incomingProfile !== 'object') {
      return jsonResponse({ error: 'Некоректний формат прогресу.' }, 400);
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
      ? sanitized.completedLessons
      : [];
    const attempts = Array.isArray(sanitized.attempts) ? sanitized.attempts : [];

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
        ? existingRow.quiz_results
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
      return jsonResponse({ error: mapSupabaseSchemaError(upsertErr) }, 500);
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

    return jsonResponse({ ok: true, points: computedPoints, streak: nextStreak });
  } catch (err) {
    console.error('Netlify progress error:', err);
    return jsonResponse({ error: 'Не вдалося обробити навчальний прогрес.' }, 500);
  }
}
