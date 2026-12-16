import { createClient } from '@supabase/supabase-js';
import type { QuizAttemptSummary, UserProfileState } from '../types';

const DEFAULT_SUPABASE_URL = 'https://zxmargbhuqaukzouxzuo.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY =
  'sb_publishable_UBBoNdOqsR2U7aff8_8ShQ_OWWne-20';

function cleanEnv(raw: unknown): string {
  return String(raw || '')
    .trim()
    .replace(/^["']+|["']+$/g, '')
    .trim();
}

const envUrl = cleanEnv(import.meta.env.VITE_SUPABASE_URL);
const envKey = cleanEnv(import.meta.env.VITE_SUPABASE_ANON_KEY);

const hasValidEnvUrl = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(envUrl);
const hasValidEnvKey = envKey.length >= 20;
const hasValidEnvPair = hasValidEnvUrl && hasValidEnvKey;

export const supabaseEnvConfigIssue: string | null =
  (envUrl && !hasValidEnvUrl)
    ? 'Некоректний VITE_SUPABASE_URL у налаштуваннях проєкту.'
    : (envUrl && !hasValidEnvKey) || (!envUrl && envKey)
    ? 'У налаштуваннях середовища мають бути вказані одночасно VITE_SUPABASE_URL та VITE_SUPABASE_ANON_KEY.'
    : null;

const supabaseUrl = hasValidEnvPair ? envUrl.replace(/\/$/, '') : DEFAULT_SUPABASE_URL;
const supabaseKey = hasValidEnvPair ? envKey : DEFAULT_SUPABASE_PUBLISHABLE_KEY;

export const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export function mapSupabaseAuthError(err: { message?: string; status?: number } | null): string {
  const msg = String(err?.message || '').toLowerCase();
  const status = Number(err?.status || 0);

  if (msg.includes('invalid login credentials')) {
    return 'Невірна електронна пошта або пароль.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Пошту ще не підтверджено. Перевір лист у поштовій скриньці (або в папці «Спам»).';
  }
  if (
    msg.includes('user already registered') ||
    msg.includes('already been registered') ||
    msg.includes('already exists')
  ) {
    return 'Акаунт із цією поштою вже існує. Спробуй увійти на вкладці «Увійти».';
  }
  if (msg.includes('password should be at least') || msg.includes('weak_password')) {
    return 'Пароль має містити щонайменше 6 символів.';
  }
  if (msg.includes('unable to validate email') || msg.includes('invalid format')) {
    return 'Вкажи коректну електронну пошту.';
  }
  if (
    status === 429 ||
    msg.includes('rate limit') ||
    msg.includes('too many requests') ||
    msg.includes('over_email_send_rate_limit')
  ) {
    return 'Забагато спроб або перевищено ліміт листів Supabase. Зачекай кілька хвилин або вимкни Confirm email у налаштуваннях Supabase.';
  }
  if (msg.includes('signups not allowed') || msg.includes('signup is disabled')) {
    return 'Реєстрацію вимкнено в налаштуваннях Supabase (Authentication → Providers → Email).';
  }
  if (msg.includes('failed to fetch') || msg.includes('network') || msg.includes('load failed')) {
    return 'Не вдалося з’єднатися із сервером Supabase. Перевір підключення до інтернету.';
  }
  return 'Помилка авторизації Supabase. Перевір пошту, пароль і спробуй ще раз.';
}

export function mapSupabaseDbError(err: { code?: string; message?: string } | null): string {
  const msg = String(err?.message || '').toLowerCase();
  if (
    msg.includes('learning_progress') &&
    (msg.includes('does not exist') || msg.includes('schema cache') || err?.code === '42P01')
  ) {
    return 'У базі Supabase відсутня таблиця learning_progress. Виконай SQL-міграцію.';
  }
  if (msg.includes('failed to fetch') || msg.includes('network') || msg.includes('load failed')) {
    return 'Не вдалося з’єднатися з базою Supabase. Перевір підключення до інтернету.';
  }
  return 'Не вдалося синхронізувати прогрес із Supabase.';
}

export interface LearningProgressRow {
  user_id: string;
  completed_lessons: string[] | null;
  points: number | null;
  streak: number | null;
  last_study_date: string | null;
  quiz_results: Record<string, unknown> | null;
  updated_at?: string | null;
}

function normalizeCompletedLessons(raw: string[] | null | undefined): string[] {
  if (!Array.isArray(raw)) return [];
  const mapped = raw.map((item) => {
    const str = String(item);
    if (str.startsWith('ua-topic-')) {
      return `topic-${str.slice(9)}`;
    }
    return str;
  });
  return Array.from(new Set(mapped));
}

function mergeAttempts(
  localAttempts: QuizAttemptSummary[],
  remoteAttempts: QuizAttemptSummary[],
): QuizAttemptSummary[] {
  const byId = new Map<string, QuizAttemptSummary>();
  for (const a of [...localAttempts, ...remoteAttempts]) {
    if (a && a.id) {
      byId.set(a.id, a);
    }
  }
  return Array.from(byId.values())
    .sort((a, b) => String(b.completedAt).localeCompare(String(a.completedAt)))
    .slice(0, 40);
}

function mergeLessonScores(
  localScores: UserProfileState['lessonScores'],
  remoteScores: UserProfileState['lessonScores'],
): UserProfileState['lessonScores'] {
  const merged: UserProfileState['lessonScores'] = { ...localScores };
  for (const [lessonId, r] of Object.entries(remoteScores || {})) {
    const l = merged[lessonId];
    if (!l) {
      merged[lessonId] = r;
    } else {
      merged[lessonId] = {
        best: Math.max(l.best, r.best),
        total: Math.max(l.total, r.total),
        attempts: Math.max(l.attempts, r.attempts),
        lastUpdated:
          l.lastUpdated > r.lastUpdated ? l.lastUpdated : r.lastUpdated,
      };
    }
  }
  return merged;
}

export async function loadAndMergeCloudProgress(
  userId: string,
  localProfile: UserProfileState,
): Promise<{
  mergedProfile: UserProfileState;
  remoteQuizResults: Record<string, unknown>;
  remotePoints: number;
  remoteStreak: number;
  remoteLastStudyDate: string | null;
}> {
  const { data, error } = await supabase
    .from('learning_progress')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle<LearningProgressRow>();

  if (error) {
    throw error;
  }

  const remoteQuizResults =
    data?.quiz_results && typeof data.quiz_results === 'object'
      ? data.quiz_results
      : {};

  const remoteV2 =
    remoteQuizResults.verhist_v2 &&
    typeof remoteQuizResults.verhist_v2 === 'object'
      ? (remoteQuizResults.verhist_v2 as Partial<UserProfileState>)
      : {};

  const remoteCompleted = normalizeCompletedLessons([
    ...(Array.isArray(data?.completed_lessons) ? data.completed_lessons : []),
    ...(Array.isArray(remoteV2.completedLessons)
      ? remoteV2.completedLessons
      : []),
  ]);

  const mergedCompleted = Array.from(
    new Set([...localProfile.completedLessons, ...remoteCompleted]),
  );

  const mergedMnemonics = Array.from(
    new Set([
      ...localProfile.masteredMnemonics,
      ...(Array.isArray(remoteV2.masteredMnemonics)
        ? remoteV2.masteredMnemonics
        : []),
    ]),
  );

  const mergedSeenDiagnostic = Array.from(
    new Set([
      ...localProfile.seenDiagnosticIds,
      ...(Array.isArray(remoteV2.seenDiagnosticIds)
        ? remoteV2.seenDiagnosticIds
        : []),
    ]),
  );

  const mergedAttempts = mergeAttempts(
    localProfile.attempts,
    Array.isArray(remoteV2.attempts) ? remoteV2.attempts : [],
  );

  const mergedScores = mergeLessonScores(
    localProfile.lessonScores,
    remoteV2.lessonScores && typeof remoteV2.lessonScores === 'object'
      ? remoteV2.lessonScores
      : {},
  );

  const mergedFavoriteQuotes = Array.from(
    new Set([
      ...(Array.isArray(localProfile.favoriteQuoteIds)
        ? localProfile.favoriteQuoteIds
        : []),
      ...(Array.isArray(remoteV2.favoriteQuoteIds)
        ? remoteV2.favoriteQuoteIds
        : []),
    ]),
  );

  const localMoodDate = localProfile.latestMood?.date ?? '';
  const remoteMoodDate =
    remoteV2.latestMood && typeof remoteV2.latestMood.date === 'string'
      ? remoteV2.latestMood.date
      : '';
  const mergedMood =
    remoteMoodDate > localMoodDate
      ? remoteV2.latestMood
      : localProfile.latestMood ?? remoteV2.latestMood;

  const localCareerDate = localProfile.careerResult?.completedAt ?? '';
  const remoteCareerDate =
    remoteV2.careerResult && typeof remoteV2.careerResult.completedAt === 'string'
      ? remoteV2.careerResult.completedAt
      : '';
  const mergedCareerResult =
    remoteCareerDate > localCareerDate
      ? remoteV2.careerResult
      : localProfile.careerResult ?? remoteV2.careerResult;

  const lg = localProfile.gameStats;
  const rg = remoteV2.gameStats;
  const mergedGameStats =
    lg || rg
      ? {
          bestTimelineScore: Math.max(lg?.bestTimelineScore ?? 0, rg?.bestTimelineScore ?? 0),
          bestTimelineStreak: Math.max(lg?.bestTimelineStreak ?? 0, rg?.bestTimelineStreak ?? 0),
          bestPairsScore: Math.max(lg?.bestPairsScore ?? 0, rg?.bestPairsScore ?? 0),
          bestBlitzScore: Math.max(lg?.bestBlitzScore ?? 0, rg?.bestBlitzScore ?? 0),
          gamesPlayed: Math.max(lg?.gamesPlayed ?? 0, rg?.gamesPlayed ?? 0),
        }
      : undefined;

  const mergedFavoriteUniversities = Array.from(
    new Set([
      ...(Array.isArray(localProfile.favoriteUniversityIds)
        ? localProfile.favoriteUniversityIds
        : []),
      ...(Array.isArray(remoteV2.favoriteUniversityIds)
        ? remoteV2.favoriteUniversityIds
        : []),
    ]),
  );

  const mergedFavoriteLibrary = Array.from(
    new Set([
      ...(Array.isArray(localProfile.favoriteLibraryIds)
        ? localProfile.favoriteLibraryIds
        : []),
      ...(Array.isArray(remoteV2.favoriteLibraryIds)
        ? remoteV2.favoriteLibraryIds
        : []),
    ]),
  );

  const mergedAtlasCompleted = Array.from(
    new Set([
      ...(Array.isArray(localProfile.atlasCompletedIds)
        ? localProfile.atlasCompletedIds
        : []),
      ...(Array.isArray(remoteV2.atlasCompletedIds)
        ? remoteV2.atlasCompletedIds
        : []),
    ]),
  );

  const mergedAtlasQuizBest =
    localProfile.atlasQuizBest && remoteV2.atlasQuizBest
      ? localProfile.atlasQuizBest.score >= remoteV2.atlasQuizBest.score
        ? localProfile.atlasQuizBest
        : remoteV2.atlasQuizBest
      : localProfile.atlasQuizBest ?? remoteV2.atlasQuizBest;

  const mergedStudyDates = Array.from(
    new Set([
      ...(Array.isArray(localProfile.studyDates) ? localProfile.studyDates : []),
      ...(Array.isArray(remoteV2.studyDates) ? remoteV2.studyDates : []),
    ]),
  ).sort();

  const mergedActivityMap = new Map<string, UserProfileState['activityLog'][number]>();
  for (const act of [
    ...(Array.isArray(localProfile.activityLog) ? localProfile.activityLog : []),
    ...(Array.isArray(remoteV2.activityLog) ? remoteV2.activityLog : []),
  ]) {
    if (act && act.id) {
      mergedActivityMap.set(act.id, act);
    }
  }
  const mergedActivityLog = Array.from(mergedActivityMap.values())
    .sort((a, b) => String(b.at).localeCompare(String(a.at)))
    .slice(0, 60);

  const mergedProfile: UserProfileState = {
    name:
      localProfile.name !== 'Абітурієнт'
        ? localProfile.name
        : typeof remoteV2.name === 'string' && remoteV2.name.trim()
        ? remoteV2.name
        : localProfile.name,
    avatarId:
      typeof remoteV2.avatarId === 'string' && remoteV2.avatarId
        ? remoteV2.avatarId
        : localProfile.avatarId,
    goalScore:
      typeof remoteV2.goalScore === 'number'
        ? remoteV2.goalScore
        : localProfile.goalScore,
    completedLessons: mergedCompleted,
    lessonScores: mergedScores,
    attempts: mergedAttempts,
    masteredMnemonics: mergedMnemonics,
    seenDiagnosticIds: mergedSeenDiagnostic,
    favoriteQuoteIds: mergedFavoriteQuotes,
    favoriteUniversityIds: mergedFavoriteUniversities,
    favoriteLibraryIds: mergedFavoriteLibrary,
    atlasCompletedIds: mergedAtlasCompleted,
    atlasQuizBest: mergedAtlasQuizBest,
    studyDates: mergedStudyDates,
    activityLog: mergedActivityLog,
    latestMood: mergedMood,
    careerResult: mergedCareerResult,
    gameStats: mergedGameStats,
    theme:
      remoteV2.theme === 'dark' || remoteV2.theme === 'light'
        ? remoteV2.theme
        : localProfile.theme,
  };

  return {
    mergedProfile,
    remoteQuizResults,
    remotePoints: data?.points ?? 0,
    remoteStreak: data?.streak ?? 0,
    remoteLastStudyDate: data?.last_study_date ?? null,
  };
}

function computeStreakFromStudyDates(studyDates: string[], baseStreak: number): number {
  if (!Array.isArray(studyDates) || studyDates.length === 0) {
    return Math.max(0, baseStreak);
  }
  const unique = Array.from(new Set(studyDates)).sort();
  let streak = 1;
  for (let i = unique.length - 1; i > 0; i--) {
    const cur = Date.parse(`${unique[i]}T00:00:00Z`);
    const prev = Date.parse(`${unique[i - 1]}T00:00:00Z`);
    if (Number.isFinite(cur) && Number.isFinite(prev) && cur - prev === 86400000) {
      streak++;
    } else {
      break;
    }
  }
  return Math.max(streak, baseStreak);
}

export async function saveCloudProgress(
  userId: string,
  profile: UserProfileState,
  existingRemoteQuizResults: Record<string, unknown> = {},
  basePoints = 0,
  baseStreak = 0,
): Promise<void> {
  const computedPoints = Math.max(
    basePoints,
    profile.completedLessons.length * 10 +
      profile.attempts.reduce((acc, a) => acc + a.score, 0),
  );
  const computedStreak = computeStreakFromStudyDates(profile.studyDates ?? [], baseStreak);
  const todayStr = new Date().toISOString().slice(0, 10);

  const payload: LearningProgressRow = {
    user_id: userId,
    completed_lessons: profile.completedLessons,
    points: computedPoints,
    streak: Math.max(1, computedStreak),
    last_study_date: todayStr,
    quiz_results: {
      ...existingRemoteQuizResults,
      verhist_v2: profile,
    },
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase
    .from('learning_progress')
    .upsert(payload, { onConflict: 'user_id' });

  if (error) {
    throw error;
  }
}
