import { useCallback, useEffect, useRef, useState } from 'react';
import { PROFILE_AVATARS } from '../data/avatars';
import type {
  AuthUser,
  CareerTestResult,
  GameStats,
  LearningActivityItem,
  QuizAttemptSummary,
  UserProfileState,
} from '../types';

const STORAGE_KEY = 'verhist_profile_v1';
const THEME_EXPLICIT_KEY = 'verhist_theme_v2_set';

function getTodayLocalDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const DEFAULT_STATE: UserProfileState = {
  name: 'Абітурієнт',
  avatarId: 'shevchenko',
  goalScore: 185,
  completedLessons: [],
  lessonScores: {},
  attempts: [],
  masteredMnemonics: [],
  seenDiagnosticIds: [],
  favoriteQuoteIds: [],
  favoriteUniversityIds: [],
  favoriteLibraryIds: [],
  atlasCompletedIds: [],
  studyDates: [],
  activityLog: [],
  theme: 'dark',
};

function sanitizeActivityLog(raw: unknown): LearningActivityItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .slice(0, 50)
    .filter((item): item is LearningActivityItem => {
      if (!item || typeof item !== 'object') return false;
      const r = item as Record<string, unknown>;
      return typeof r.id === 'string' && typeof r.title === 'string' && typeof r.at === 'string';
    })
    .map((item) => ({
      id: item.id,
      type:
        item.type === 'quiz' ||
        item.type === 'atlas' ||
        item.type === 'mnemonic' ||
        item.type === 'game'
          ? item.type
          : 'lesson',
      title: item.title,
      detail: typeof item.detail === 'string' ? item.detail : undefined,
      at: item.at,
    }));
}

function sanitizeProfileState(raw: Partial<UserProfileState>): UserProfileState {
  const validAvatar = PROFILE_AVATARS.some((a) => a.id === raw.avatarId)
    ? (raw.avatarId as string)
    : 'shevchenko';

  const rawStudyDates = Array.isArray(raw.studyDates)
    ? Array.from(
        new Set(
          raw.studyDates
            .map((d) => String(d || '').trim())
            .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)),
        ),
      ).sort()
    : [];

  return {
    ...DEFAULT_STATE,
    ...raw,
    name: typeof raw.name === 'string' && raw.name.trim() ? raw.name : 'Абітурієнт',
    avatarId: validAvatar,
    completedLessons: Array.isArray(raw.completedLessons) ? raw.completedLessons : [],
    lessonScores:
      raw.lessonScores && typeof raw.lessonScores === 'object' ? raw.lessonScores : {},
    attempts: Array.isArray(raw.attempts) ? raw.attempts : [],
    masteredMnemonics: Array.isArray(raw.masteredMnemonics) ? raw.masteredMnemonics : [],
    seenDiagnosticIds: Array.isArray(raw.seenDiagnosticIds) ? raw.seenDiagnosticIds : [],
    favoriteQuoteIds: Array.isArray(raw.favoriteQuoteIds) ? raw.favoriteQuoteIds : [],
    favoriteUniversityIds: Array.isArray(raw.favoriteUniversityIds)
      ? raw.favoriteUniversityIds
      : [],
    favoriteLibraryIds: Array.isArray(raw.favoriteLibraryIds) ? raw.favoriteLibraryIds : [],
    atlasCompletedIds: Array.isArray(raw.atlasCompletedIds) ? raw.atlasCompletedIds : [],
    atlasQuizBest:
      raw.atlasQuizBest &&
      typeof raw.atlasQuizBest === 'object' &&
      typeof raw.atlasQuizBest.score === 'number' &&
      typeof raw.atlasQuizBest.total === 'number'
        ? raw.atlasQuizBest
        : undefined,
    studyDates: rawStudyDates,
    activityLog: sanitizeActivityLog(raw.activityLog),
    latestMood:
      raw.latestMood && typeof raw.latestMood.moodId === 'string' ? raw.latestMood : undefined,
    careerResult:
      raw.careerResult &&
      typeof raw.careerResult.topDimension === 'string' &&
      Array.isArray(raw.careerResult.topProfessionIds)
        ? raw.careerResult
        : undefined,
    gameStats:
      raw.gameStats && typeof raw.gameStats === 'object'
        ? {
            bestTimelineScore: Number(raw.gameStats.bestTimelineScore) || 0,
            bestTimelineStreak: Number(raw.gameStats.bestTimelineStreak) || 0,
            bestPairsScore: Number(raw.gameStats.bestPairsScore) || 0,
            bestBlitzScore: Number(raw.gameStats.bestBlitzScore) || 0,
            gamesPlayed: Number(raw.gameStats.gamesPlayed) || 0,
          }
        : undefined,
    theme: raw.theme === 'light' ? 'light' : 'dark',
  };
}

function loadInitialState(): UserProfileState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const explicitTheme = window.localStorage.getItem(THEME_EXPLICIT_KEY);
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_STATE,
        theme: explicitTheme === 'light' ? 'light' : 'dark',
      };
    }
    const sanitized = sanitizeProfileState(JSON.parse(raw) as Partial<UserProfileState>);
    return {
      ...sanitized,
      theme: explicitTheme === 'light' ? 'light' : 'dark',
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export type CloudSyncStatus = 'local' | 'syncing' | 'synced' | 'error';

export interface SignUpParams {
  username: string;
  password: string;
  confirmPassword: string;
  displayName?: string;
  website?: string;
  formStartedAt?: number;
}

export interface SignUpOutcome {
  ok: boolean;
  alreadyExists?: boolean;
}

async function parseJsonSafe(res: Response): Promise<Record<string, unknown>> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export function useUserProfile() {
  const [profile, setProfile] = useState<UserProfileState>(loadInitialState);
  const [cloudUser, setCloudUser] = useState<AuthUser | null>(null);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('local');
  const [authMessage, setAuthMessage] = useState<string>(
    'Увійди за логіном або створи акаунт без пошти, щоб зберігати свій прогрес у базі Supabase.',
  );
  const [authIsError, setAuthIsError] = useState(false);

  const cloudQueueRef = useRef<Promise<void>>(Promise.resolve());
  const skipNextCloudSaveRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);
  const profileRef = useRef(profile);
  profileRef.current = profile;

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage quota issues
    }
  }, [profile]);

  useEffect(() => {
    const root = document.documentElement;
    if (profile.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [profile.theme]);

  const loadCloudProgress = useCallback(async (user: AuthUser) => {
    setSyncStatus('syncing');
    setAuthIsError(false);
    setAuthMessage('Завантажуємо твій прогрес із бази Supabase...');

    try {
      const res = await fetch('/api/progress', {
        method: 'GET',
        credentials: 'include',
        headers: { 'X-Requested-With': 'VerHist' },
      });
      const data = await parseJsonSafe(res);
      if (!res.ok) {
        throw new Error(typeof data.error === 'string' ? data.error : 'Помилка завантаження');
      }

      const remoteProgress =
        data.progress && typeof data.progress === 'object'
          ? (data.progress as Partial<UserProfileState>)
          : {};

      const sanitized = sanitizeProfileState({
        ...remoteProgress,
        name:
          typeof remoteProgress.name === 'string' && remoteProgress.name.trim()
            ? remoteProgress.name
            : user.displayName || user.username,
      });

      let explicitTheme: string | null = null;
      try {
        explicitTheme = window.localStorage.getItem(THEME_EXPLICIT_KEY);
      } catch {
        // ignore
      }
      if (!explicitTheme) {
        sanitized.theme = 'dark';
      } else {
        sanitized.theme = explicitTheme === 'light' ? 'light' : 'dark';
      }

      skipNextCloudSaveRef.current = true;
      setProfile(sanitized);
      setSyncStatus('synced');
      setAuthIsError(false);
      setAuthMessage('Особистий прогрес синхронізовано з Supabase.');
    } catch (err) {
      console.error('loadCloudProgress error:', err);
      setSyncStatus('error');
      setAuthIsError(true);
      setAuthMessage(
        err instanceof Error
          ? err.message
          : 'Не вдалося завантажити прогрес із сервера.',
      );
    }
  }, []);

  const saveProgressToServer = useCallback(async (snapshot: UserProfileState) => {
    const res = await fetch('/api/progress', {
      method: 'PUT',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'VerHist',
      },
      body: JSON.stringify({ profile: snapshot }),
    });
    const data = await parseJsonSafe(res);
    if (!res.ok) {
      throw new Error(typeof data.error === 'string' ? data.error : 'Помилка збереження');
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    fetch('/api/auth/me', {
      method: 'GET',
      credentials: 'include',
      headers: { 'X-Requested-With': 'VerHist' },
    })
      .then((res) => parseJsonSafe(res))
      .then((data) => {
        if (!mounted) return;
        const rawUser = data.user as AuthUser | null | undefined;
        if (rawUser && typeof rawUser.id === 'string' && typeof rawUser.username === 'string') {
          setCloudUser(rawUser);
          void loadCloudProgress(rawUser);
        } else {
          setCloudUser(null);
          setSyncStatus('local');
        }
      })
      .catch(() => {
        if (mounted) {
          setCloudUser(null);
          setSyncStatus('local');
        }
      });

    return () => {
      mounted = false;
    };
  }, [loadCloudProgress]);

  useEffect(() => {
    if (!cloudUser) return;
    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }

    const snapshot = profile;
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      setSyncStatus('syncing');
      cloudQueueRef.current = cloudQueueRef.current
        .catch(() => {})
        .then(async () => {
          await saveProgressToServer(snapshot);
          setSyncStatus('synced');
          setAuthIsError(false);
          setAuthMessage('Особистий прогрес синхронізовано з Supabase.');
        })
        .catch((err) => {
          console.error('cloudSave error:', err);
          setSyncStatus('error');
          setAuthIsError(true);
          setAuthMessage(
            err instanceof Error
              ? err.message
              : 'Не вдалося зберегти прогрес у базі Supabase.',
          );
        });
    }, 350);

    return () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
    };
  }, [profile, cloudUser, saveProgressToServer]);

  const signIn = useCallback(
    async (username: string, password: string): Promise<boolean> => {
      setAuthIsError(false);
      setAuthMessage('Перевіряємо логін і пароль...');

      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'VerHist',
          },
          body: JSON.stringify({
            username: username.trim(),
            password,
          }),
        });
        const data = await parseJsonSafe(res);
        if (!res.ok) {
          setAuthIsError(true);
          setAuthMessage(
            typeof data.error === 'string'
              ? data.error
              : res.status >= 502
              ? 'Сервер не встиг отримати відповідь від бази Supabase. Перевірте SUPABASE_URL у налаштуваннях.'
              : 'Невірний логін або пароль.',
          );
          return false;
        }

        const user = data.user as AuthUser | undefined;
        if (!user?.id) {
          setAuthIsError(true);
          setAuthMessage('Сервер не повернув дані користувача.');
          return false;
        }

        // Isolate incoming user from any prior guest or account state
        setCloudUser(user);
        await loadCloudProgress(user);
        setAuthIsError(false);
        setAuthMessage(`Вітаємо, ${user.displayName || user.username}!`);
        return true;
      } catch {
        setAuthIsError(true);
        setAuthMessage('Не вдалося з’єднатися із сервером авторизації.');
        return false;
      }
    },
    [loadCloudProgress],
  );

  const signUp = useCallback(
    async (params: SignUpParams): Promise<SignUpOutcome> => {
      setAuthIsError(false);
      setAuthMessage('Створюємо твій акаунт...');

      const currentGuest = profileRef.current;
      const hasGuestActivity =
        currentGuest.completedLessons.length > 0 ||
        currentGuest.attempts.length > 0 ||
        currentGuest.masteredMnemonics.length > 0 ||
        Boolean(currentGuest.careerResult) ||
        Boolean(currentGuest.gameStats?.gamesPlayed);

      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          credentials: 'include',
          headers: {
            'Content-Type': 'application/json',
            'X-Requested-With': 'VerHist',
          },
          body: JSON.stringify({
            username: params.username.trim(),
            password: params.password,
            confirmPassword: params.confirmPassword,
            displayName: params.displayName?.trim() || '',
            website: params.website || '',
            formStartedAt: params.formStartedAt,
            initialProfile: hasGuestActivity ? currentGuest : undefined,
          }),
        });

        const data = await parseJsonSafe(res);
        if (!res.ok) {
          setAuthIsError(true);
          setAuthMessage(
            typeof data.error === 'string'
              ? data.error
              : res.status >= 502
              ? 'Сервер не встиг отримати відповідь від бази Supabase. Перевірте SUPABASE_URL у налаштуваннях.'
              : 'Не вдалося зареєструватися.',
          );
          return {
            ok: false,
            alreadyExists: res.status === 409,
          };
        }

        const user = data.user as AuthUser | undefined;
        if (!user?.id) {
          setAuthIsError(true);
          setAuthMessage('Сервер не повернув профіль після реєстрації.');
          return { ok: false };
        }

        setCloudUser(user);
        await loadCloudProgress(user);
        setAuthIsError(false);
        setAuthMessage('Акаунт успішно створено та підключено до Supabase!');
        return { ok: true };
      } catch {
        setAuthIsError(true);
        setAuthMessage('Не вдалося з’єднатися із сервером реєстрації.');
        return { ok: false };
      }
    },
    [loadCloudProgress],
  );

  const signOut = useCallback(async () => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
      if (cloudUser) {
        await saveProgressToServer(profileRef.current).catch(() => {});
      }
    }
    await cloudQueueRef.current.catch(() => {});

    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers: { 'X-Requested-With': 'VerHist' },
      });
    } catch {
      // Proceed to clear local session view regardless of transient network failure
    }

    const activeTheme = profileRef.current.theme;
    skipNextCloudSaveRef.current = true;
    setCloudUser(null);
    setSyncStatus('local');
    setAuthIsError(false);
    setAuthMessage('Ви вийшли з акаунта. Дані попереднього користувача очищено.');

    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }

    setProfile({
      ...DEFAULT_STATE,
      theme: activeTheme,
    });
  }, [cloudUser, saveProgressToServer]);

  const syncNow = useCallback(async () => {
    if (!cloudUser) return;
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
      setSyncStatus('syncing');
      try {
        await saveProgressToServer(profileRef.current);
      } catch {
        // loadCloudProgress will report status
      }
    }
    await loadCloudProgress(cloudUser);
  }, [cloudUser, loadCloudProgress, saveProgressToServer]);

  const setName = useCallback((name: string) => {
    setProfile((prev) => ({ ...prev, name }));
  }, []);

  const setAvatarId = useCallback((avatarId: string) => {
    if (!PROFILE_AVATARS.some((a) => a.id === avatarId)) return;
    setProfile((prev) => ({ ...prev, avatarId }));
  }, []);

  const setGoalScore = useCallback((goalScore: number) => {
    setProfile((prev) => ({ ...prev, goalScore }));
  }, []);

  const toggleTheme = useCallback(() => {
    setProfile((prev) => {
      const nextTheme = prev.theme === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(THEME_EXPLICIT_KEY, nextTheme);
      } catch {
        // Ignore storage errors
      }
      return {
        ...prev,
        theme: nextTheme,
      };
    });
  }, []);

  const appendStudyAndActivity = (
    prev: UserProfileState,
    entry?: Omit<LearningActivityItem, 'id' | 'at'>,
  ): { studyDates: string[]; activityLog: LearningActivityItem[] } => {
    const today = getTodayLocalDate();
    const nextStudyDates = prev.studyDates.includes(today)
      ? prev.studyDates
      : [...prev.studyDates, today].slice(-180);
    if (!entry) {
      return { studyDates: nextStudyDates, activityLog: prev.activityLog };
    }
    const nextEntry: LearningActivityItem = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      ...entry,
      at: new Date().toISOString(),
    };
    return {
      studyDates: nextStudyDates,
      activityLog: [nextEntry, ...prev.activityLog].slice(0, 50),
    };
  };

  const toggleLessonCompleted = useCallback((lessonId: string, lessonTitle?: string) => {
    setProfile((prev) => {
      const exists = prev.completedLessons.includes(lessonId);
      const nextCompleted = exists
        ? prev.completedLessons.filter((id) => id !== lessonId)
        : [...prev.completedLessons, lessonId];
      const activity = exists
        ? { studyDates: prev.studyDates, activityLog: prev.activityLog }
        : appendStudyAndActivity(prev, {
            type: 'lesson',
            title: lessonTitle ? `Вивчено тему: ${lessonTitle}` : `Завершено урок (${lessonId})`,
          });
      return {
        ...prev,
        completedLessons: nextCompleted,
        ...activity,
      };
    });
  }, []);

  const recordQuizAttempt = useCallback((attempt: QuizAttemptSummary) => {
    setProfile((prev) => {
      const nextCompleted =
        attempt.lessonId &&
        attempt.score / attempt.total >= 0.5 &&
        !prev.completedLessons.includes(attempt.lessonId)
          ? [...prev.completedLessons, attempt.lessonId]
          : prev.completedLessons;

      const nextLessonScores = { ...prev.lessonScores };
      if (attempt.lessonId) {
        const existing = nextLessonScores[attempt.lessonId];
        nextLessonScores[attempt.lessonId] = {
          best: existing ? Math.max(existing.best, attempt.score) : attempt.score,
          total: attempt.total,
          attempts: (existing?.attempts ?? 0) + 1,
          lastUpdated: attempt.completedAt,
        };
      }

      const pct = Math.round((attempt.score / Math.max(1, attempt.total)) * 100);
      const activity = appendStudyAndActivity(prev, {
        type: attempt.mode === 'atlas' ? 'atlas' : 'quiz',
        title: attempt.title,
        detail: `${attempt.score}/${attempt.total} (${pct}%)${
          attempt.nmtScaleScore ? ` · ${attempt.nmtScaleScore} б. НМТ` : ''
        }`,
      });

      const nextAtlasBest =
        attempt.mode === 'atlas'
          ? !prev.atlasQuizBest || attempt.score >= prev.atlasQuizBest.score
            ? {
                score: attempt.score,
                total: attempt.total,
                lastUpdated: attempt.completedAt,
              }
            : prev.atlasQuizBest
          : prev.atlasQuizBest;

      return {
        ...prev,
        completedLessons: nextCompleted,
        lessonScores: nextLessonScores,
        attempts: [attempt, ...prev.attempts].slice(0, 40),
        atlasQuizBest: nextAtlasBest,
        ...activity,
      };
    });
  }, []);

  const recordDiagnosticSeenIds = useCallback((ids: string[], cycleReset: boolean) => {
    setProfile((prev) => ({
      ...prev,
      seenDiagnosticIds: cycleReset
        ? ids
        : Array.from(new Set([...prev.seenDiagnosticIds, ...ids])),
    }));
  }, []);

  const toggleMnemonicMastered = useCallback((mnemonicId: string) => {
    setProfile((prev) => {
      const exists = prev.masteredMnemonics.includes(mnemonicId);
      const nextMastered = exists
        ? prev.masteredMnemonics.filter((id) => id !== mnemonicId)
        : [...prev.masteredMnemonics, mnemonicId];
      const activity = exists
        ? { studyDates: prev.studyDates, activityLog: prev.activityLog }
        : appendStudyAndActivity(prev, {
            type: 'mnemonic',
            title: 'Закріплено історичну дату в асоціаціях',
          });
      return {
        ...prev,
        masteredMnemonics: nextMastered,
        ...activity,
      };
    });
  }, []);

  const toggleFavoriteQuote = useCallback((quoteId: string) => {
    setProfile((prev) => {
      const current = prev.favoriteQuoteIds ?? [];
      const exists = current.includes(quoteId);
      return {
        ...prev,
        favoriteQuoteIds: exists
          ? current.filter((id) => id !== quoteId)
          : [...current, quoteId],
      };
    });
  }, []);

  const toggleFavoriteUniversity = useCallback((uniId: string) => {
    setProfile((prev) => {
      const current = prev.favoriteUniversityIds ?? [];
      const exists = current.includes(uniId);
      return {
        ...prev,
        favoriteUniversityIds: exists
          ? current.filter((id) => id !== uniId)
          : [...current, uniId],
      };
    });
  }, []);

  const toggleFavoriteLibrary = useCallback((entryId: string) => {
    setProfile((prev) => {
      const current = prev.favoriteLibraryIds ?? [];
      const exists = current.includes(entryId);
      return {
        ...prev,
        favoriteLibraryIds: exists
          ? current.filter((id) => id !== entryId)
          : [...current, entryId],
      };
    });
  }, []);

  const recordAtlasTaskCompleted = useCallback((taskId: string, mapTitle: string) => {
    setProfile((prev) => {
      const current = prev.atlasCompletedIds ?? [];
      const already = current.includes(taskId);
      const activity = appendStudyAndActivity(prev, {
        type: 'atlas',
        title: `Атлас: ${mapTitle}`,
        detail: 'Виконано картографічне завдання',
      });
      return {
        ...prev,
        atlasCompletedIds: already ? current : [...current, taskId],
        ...activity,
      };
    });
  }, []);

  const setLatestMood = useCallback((moodId: string) => {
    setProfile((prev) => ({
      ...prev,
      latestMood: {
        moodId,
        date: new Date().toISOString(),
      },
    }));
  }, []);

  const saveCareerResult = useCallback((result: CareerTestResult) => {
    setProfile((prev) => ({
      ...prev,
      careerResult: result,
    }));
  }, []);

  const recordGameResult = useCallback((patch: Partial<Omit<GameStats, 'gamesPlayed'>>) => {
    setProfile((prev) => {
      const cur: GameStats = prev.gameStats ?? {
        bestTimelineScore: 0,
        bestTimelineStreak: 0,
        bestPairsScore: 0,
        bestBlitzScore: 0,
        gamesPlayed: 0,
      };
      const activity = appendStudyAndActivity(prev, {
        type: 'game',
        title: 'Історична гра завершена',
        detail: `Зіграно партій: ${cur.gamesPlayed + 1}`,
      });
      return {
        ...prev,
        gameStats: {
          bestTimelineScore: Math.max(cur.bestTimelineScore, patch.bestTimelineScore ?? 0),
          bestTimelineStreak: Math.max(cur.bestTimelineStreak, patch.bestTimelineStreak ?? 0),
          bestPairsScore: Math.max(cur.bestPairsScore, patch.bestPairsScore ?? 0),
          bestBlitzScore: Math.max(cur.bestBlitzScore, patch.bestBlitzScore ?? 0),
          gamesPlayed: cur.gamesPlayed + 1,
        },
        ...activity,
      };
    });
  }, []);

  const resetProgress = useCallback(() => {
    setProfile((prev) => ({
      ...DEFAULT_STATE,
      name: prev.name,
      avatarId: prev.avatarId,
      theme: prev.theme,
    }));
  }, []);

  const currentAvatar =
    PROFILE_AVATARS.find((a) => a.id === profile.avatarId) ?? PROFILE_AVATARS[0];

  return {
    profile,
    currentAvatar,
    cloudUser,
    syncStatus,
    authMessage,
    authIsError,
    signIn,
    signUp,
    signOut,
    syncNow,
    setName,
    setAvatarId,
    setGoalScore,
    toggleTheme,
    toggleLessonCompleted,
    recordQuizAttempt,
    recordDiagnosticSeenIds,
    toggleMnemonicMastered,
    toggleFavoriteQuote,
    toggleFavoriteUniversity,
    toggleFavoriteLibrary,
    recordAtlasTaskCompleted,
    setLatestMood,
    saveCareerResult,
    recordGameResult,
    resetProgress,
  };
}
