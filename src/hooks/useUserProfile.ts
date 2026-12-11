import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { PROFILE_AVATARS } from '../data/avatars';
import {
  loadAndMergeCloudProgress,
  saveCloudProgress,
  supabase,
} from '../lib/supabase';
import type {
  CareerTestResult,
  GameStats,
  QuizAttemptSummary,
  UserProfileState,
} from '../types';

const STORAGE_KEY = 'verhist_profile_v1';
const THEME_EXPLICIT_KEY = 'verhist_theme_v2_set';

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
  theme: 'dark',
};

function sanitizeProfileState(
  raw: Partial<UserProfileState>,
): UserProfileState {
  const validAvatar = PROFILE_AVATARS.some((a) => a.id === raw.avatarId)
    ? (raw.avatarId as string)
    : 'shevchenko';

  return {
    ...DEFAULT_STATE,
    ...raw,
    avatarId: validAvatar,
    completedLessons: Array.isArray(raw.completedLessons)
      ? raw.completedLessons
      : [],
    lessonScores:
      raw.lessonScores && typeof raw.lessonScores === 'object'
        ? raw.lessonScores
        : {},
    attempts: Array.isArray(raw.attempts) ? raw.attempts : [],
    masteredMnemonics: Array.isArray(raw.masteredMnemonics)
      ? raw.masteredMnemonics
      : [],
    seenDiagnosticIds: Array.isArray(raw.seenDiagnosticIds)
      ? raw.seenDiagnosticIds
      : [],
    favoriteQuoteIds: Array.isArray(raw.favoriteQuoteIds)
      ? raw.favoriteQuoteIds
      : [],
    favoriteUniversityIds: Array.isArray(raw.favoriteUniversityIds)
      ? raw.favoriteUniversityIds
      : [],
    latestMood:
      raw.latestMood && typeof raw.latestMood.moodId === 'string'
        ? raw.latestMood
        : undefined,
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

function translateSupabaseAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Невірна електронна пошта або пароль. Перевір дані або натисни «Забули пароль?».';
  }
  if (lower.includes('email not confirmed')) {
    return 'Електронну пошту ще не підтверджено. Перевір пошту (і папку «Спам») або надішли лист повторно нижче.';
  }
  if (lower.includes('already registered') || lower.includes('already been registered')) {
    return 'Акаунт із цією поштою вже існує. Спробуй увійти на вкладці «Увійти».';
  }
  if (lower.includes('error sending confirmation') || lower.includes('unexpected_failure')) {
    return 'Supabase не зміг надіслати лист підтвердження (ліміт вбудованої пошти — до 2 листів/год на безкоштовному тарифі). Зачекай або вимкни Confirm email у панелі Supabase.';
  }
  if (lower.includes('for security purposes, you can only request this after')) {
    return 'Зачекай близько 60 секунд перед повторним надсиланням листа.';
  }
  if (lower.includes('password should be at least') || lower.includes('weak_password')) {
    return 'Пароль має містити щонайменше 6 символів.';
  }
  if (lower.includes('unable to validate email') || lower.includes('invalid email')) {
    return 'Вкажи коректну електронну пошту.';
  }
  if (lower.includes('signups not allowed')) {
    return 'Реєстрацію нових акаунтів вимкнено в налаштуваннях Supabase.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Перевищено ліміт листів або спроб (у Supabase безкоштовного тарифу — 2 листи/год). Спробуй пізніше або вимкни Confirm email у Supabase.';
  }
  if (lower.includes('failed to fetch') || lower.includes('network')) {
    return 'Не вдалося з’єднатися з Supabase. Перевір інтернет і спробуй ще раз.';
  }
  return message;
}

export interface SignUpOutcome {
  ok: boolean;
  needsConfirmation?: boolean;
  alreadyExists?: boolean;
}

export function useUserProfile() {
  const [profile, setProfile] = useState<UserProfileState>(loadInitialState);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('local');
  const [authMessage, setAuthMessage] = useState<string>(
    'Акаунт зберігає твій прогрес, пройдені тести, ігри й профорієнтацію у хмарній базі Supabase.',
  );
  const [authIsError, setAuthIsError] = useState(false);
  const [pendingConfirmEmail, setPendingConfirmEmail] = useState<string | null>(null);
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState(false);

  const remoteMetaRef = useRef<{
    quizResults: Record<string, unknown>;
    points: number;
    streak: number;
  }>({ quizResults: {}, points: 0, streak: 0 });
  const cloudQueueRef = useRef<Promise<void>>(Promise.resolve());
  const skipNextCloudSaveRef = useRef(false);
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

  const syncFromCloud = useCallback(async (user: User) => {
    setSyncStatus('syncing');
    setAuthIsError(false);
    setAuthMessage('Завантажуємо твій прогрес із хмари...');

    try {
      const result = await loadAndMergeCloudProgress(user.id, profileRef.current);
      remoteMetaRef.current = {
        quizResults: result.remoteQuizResults,
        points: result.remotePoints,
        streak: result.remoteStreak,
      };
      const sanitized = sanitizeProfileState(result.mergedProfile);
      let explicitTheme: string | null = null;
      try {
        explicitTheme = window.localStorage.getItem(THEME_EXPLICIT_KEY);
      } catch {
        // ignore storage errors
      }
      if (!explicitTheme) {
        sanitized.theme = 'dark';
      }
      skipNextCloudSaveRef.current = true;
      setProfile(sanitized);

      await saveCloudProgress(
        user.id,
        sanitized,
        result.remoteQuizResults,
        result.remotePoints,
        result.remoteStreak,
      );

      setSyncStatus('synced');
      setAuthIsError(false);
      setAuthMessage('Прогрес синхронізовано з Supabase.');
    } catch (err) {
      console.error('Supabase cloudLoad error:', err);
      setSyncStatus('error');
      setAuthIsError(true);
      setAuthMessage(
        'Не вдалося синхронізувати прогрес. Локальна копія збережена.',
      );
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!mounted) return;
        const user = session?.user ?? null;
        setCloudUser(user);
        if (user) {
          void syncFromCloud(user);
        } else {
          setSyncStatus('local');
        }
      })
      .catch(() => {
        if (mounted) setSyncStatus('local');
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryMode(true);
      }
      const user = session?.user ?? null;
      setCloudUser(user);
      if (user) {
        setPendingConfirmEmail(null);
        void syncFromCloud(user);
      } else {
        setSyncStatus('local');
        setAuthIsError(false);
        setAuthMessage(
          'Вийшли з акаунта. Цей пристрій і далі зберігає локальну копію.',
        );
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [syncFromCloud]);

  // Queue cloud upsert on profile changes when signed in
  useEffect(() => {
    if (!cloudUser) return;
    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }

    const userId = cloudUser.id;
    const snapshot = profile;
    const timer = window.setTimeout(() => {
      setSyncStatus('syncing');
      cloudQueueRef.current = cloudQueueRef.current
        .catch(() => {})
        .then(async () => {
          await saveCloudProgress(
            userId,
            snapshot,
            remoteMetaRef.current.quizResults,
            remoteMetaRef.current.points,
            remoteMetaRef.current.streak,
          );
          setSyncStatus('synced');
          setAuthIsError(false);
          setAuthMessage('Прогрес синхронізовано з Supabase.');
        })
        .catch((err) => {
          console.error('Supabase cloudSave error:', err);
          setSyncStatus('error');
          setAuthIsError(true);
          setAuthMessage(
            'Не вдалося синхронізувати прогрес. Локальна копія залишилася.',
          );
        });
    }, 500);

    return () => window.clearTimeout(timer);
  }, [profile, cloudUser]);

  const signIn = useCallback(async (email: string, password: string) => {
    setAuthIsError(false);
    setAuthMessage('Виконуємо вхід...');
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        if (error.message.toLowerCase().includes('email not confirmed')) {
          setPendingConfirmEmail(email.trim());
        }
        setAuthIsError(true);
        setAuthMessage(translateSupabaseAuthError(error.message));
        return false;
      }
      setPendingConfirmEmail(null);
      setAuthIsError(false);
      setAuthMessage('Вхід виконано! Синхронізуємо прогрес...');
      return true;
    } catch (err) {
      setAuthIsError(true);
      setAuthMessage(
        translateSupabaseAuthError(err instanceof Error ? err.message : 'failed to fetch'),
      );
      return false;
    }
  }, []);

  const signUp = useCallback(
    async (
      email: string,
      password: string,
      displayName?: string,
    ): Promise<SignUpOutcome> => {
      const cleanEmail = email.trim();
      setAuthIsError(false);
      setAuthMessage('Створюємо акаунт...');
      const trimmedName = displayName?.trim();
      if (trimmedName) {
        setProfile((prev) => ({ ...prev, name: trimmedName }));
      }
      try {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo:
              typeof window !== 'undefined' ? window.location.origin : undefined,
            data: trimmedName ? { display_name: trimmedName } : undefined,
          },
        });
        if (error) {
          setAuthIsError(true);
          setAuthMessage(translateSupabaseAuthError(error.message));
          return { ok: false };
        }
        // GoTrue anti-enumeration: existing confirmed account returns identities: [] with no email sent
        if (
          data.user &&
          Array.isArray(data.user.identities) &&
          data.user.identities.length === 0
        ) {
          setPendingConfirmEmail(null);
          setAuthIsError(true);
          setAuthMessage(
            'Акаунт із цією поштою вже існує! Перейди на вкладку «Увійти» або натисни «Забули пароль?».',
          );
          return { ok: false, alreadyExists: true };
        }
        if (!data.session) {
          setPendingConfirmEmail(cleanEmail);
          setAuthIsError(false);
          setAuthMessage(
            'Акаунт створено! Ми надіслали лист підтвердження на вашу пошту (перевірте також «Спам»). Перейдіть за посиланням у листі, щоб увійти.',
          );
          return { ok: true, needsConfirmation: true };
        }
        setPendingConfirmEmail(null);
        setAuthIsError(false);
        setAuthMessage('Акаунт створено та підключено до хмарної бази!');
        return { ok: true, needsConfirmation: false };
      } catch (err) {
        setAuthIsError(true);
        setAuthMessage(
          translateSupabaseAuthError(err instanceof Error ? err.message : 'failed to fetch'),
        );
        return { ok: false };
      }
    },
    [],
  );

  const resendConfirmation = useCallback(async (email: string) => {
    const cleanEmail = email.trim();
    if (!cleanEmail) return false;
    setAuthIsError(false);
    setAuthMessage('Надсилаємо лист підтвердження повторно...');
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: cleanEmail,
        options: {
          emailRedirectTo:
            typeof window !== 'undefined' ? window.location.origin : undefined,
        },
      });
      if (error) {
        setAuthIsError(true);
        setAuthMessage(translateSupabaseAuthError(error.message));
        return false;
      }
      setAuthIsError(false);
      setAuthMessage('Лист підтвердження надіслано ще раз! Перевірте пошту та папку «Спам».');
      return true;
    } catch (err) {
      setAuthIsError(true);
      setAuthMessage(
        translateSupabaseAuthError(err instanceof Error ? err.message : 'failed to fetch'),
      );
      return false;
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setAuthIsError(true);
      setAuthMessage('Вкажи електронну пошту, на яку зареєстровано акаунт.');
      return false;
    }
    setAuthIsError(false);
    setAuthMessage('Надсилаємо інструкцію для відновлення пароля...');
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo:
          typeof window !== 'undefined' ? window.location.origin : undefined,
      });
      if (error) {
        setAuthIsError(true);
        setAuthMessage(translateSupabaseAuthError(error.message));
        return false;
      }
      setAuthIsError(false);
      setAuthMessage('Лист для зміни пароля надіслано! Перевірте вашу пошту.');
      return true;
    } catch (err) {
      setAuthIsError(true);
      setAuthMessage(
        translateSupabaseAuthError(err instanceof Error ? err.message : 'failed to fetch'),
      );
      return false;
    }
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    setAuthIsError(false);
    setAuthMessage('Оновлюємо пароль...');
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        setAuthIsError(true);
        setAuthMessage(translateSupabaseAuthError(error.message));
        return false;
      }
      setPasswordRecoveryMode(false);
      setAuthIsError(false);
      setAuthMessage('Пароль успішно оновлено!');
      return true;
    } catch (err) {
      setAuthIsError(true);
      setAuthMessage(
        translateSupabaseAuthError(err instanceof Error ? err.message : 'failed to fetch'),
      );
      return false;
    }
  }, []);

  const signOut = useCallback(async () => {
    await cloudQueueRef.current.catch(() => {});
    try {
      const { error } = await supabase.auth.signOut();
      if (error) {
        setAuthIsError(true);
        setAuthMessage(translateSupabaseAuthError(error.message));
        return;
      }
      setCloudUser(null);
      setSyncStatus('local');
      setPasswordRecoveryMode(false);
      setAuthIsError(false);
      setAuthMessage('Ви вийшли з акаунта.');
    } catch (err) {
      setAuthIsError(true);
      setAuthMessage(
        translateSupabaseAuthError(err instanceof Error ? err.message : 'failed to fetch'),
      );
    }
  }, []);

  const syncNow = useCallback(async () => {
    if (!cloudUser) return;
    await syncFromCloud(cloudUser);
  }, [cloudUser, syncFromCloud]);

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

  const toggleLessonCompleted = useCallback((lessonId: string) => {
    setProfile((prev) => {
      const exists = prev.completedLessons.includes(lessonId);
      return {
        ...prev,
        completedLessons: exists
          ? prev.completedLessons.filter((id) => id !== lessonId)
          : [...prev.completedLessons, lessonId],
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

      return {
        ...prev,
        completedLessons: nextCompleted,
        lessonScores: nextLessonScores,
        attempts: [attempt, ...prev.attempts].slice(0, 40),
      };
    });
  }, []);

  const recordDiagnosticSeenIds = useCallback(
    (ids: string[], cycleReset: boolean) => {
      setProfile((prev) => ({
        ...prev,
        seenDiagnosticIds: cycleReset
          ? ids
          : Array.from(new Set([...prev.seenDiagnosticIds, ...ids])),
      }));
    },
    [],
  );

  const toggleMnemonicMastered = useCallback((mnemonicId: string) => {
    setProfile((prev) => {
      const exists = prev.masteredMnemonics.includes(mnemonicId);
      return {
        ...prev,
        masteredMnemonics: exists
          ? prev.masteredMnemonics.filter((id) => id !== mnemonicId)
          : [...prev.masteredMnemonics, mnemonicId],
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

  const recordGameResult = useCallback(
    (patch: Partial<Omit<GameStats, 'gamesPlayed'>>) => {
      setProfile((prev) => {
        const cur: GameStats = prev.gameStats ?? {
          bestTimelineScore: 0,
          bestTimelineStreak: 0,
          bestPairsScore: 0,
          bestBlitzScore: 0,
          gamesPlayed: 0,
        };
        return {
          ...prev,
          gameStats: {
            bestTimelineScore: Math.max(cur.bestTimelineScore, patch.bestTimelineScore ?? 0),
            bestTimelineStreak: Math.max(cur.bestTimelineStreak, patch.bestTimelineStreak ?? 0),
            bestPairsScore: Math.max(cur.bestPairsScore, patch.bestPairsScore ?? 0),
            bestBlitzScore: Math.max(cur.bestBlitzScore, patch.bestBlitzScore ?? 0),
            gamesPlayed: cur.gamesPlayed + 1,
          },
        };
      });
    },
    [],
  );

  const resetProgress = useCallback(() => {
    setProfile((prev) => ({
      ...DEFAULT_STATE,
      name: prev.name,
      avatarId: prev.avatarId,
      theme: prev.theme,
    }));
  }, []);

  const currentAvatar =
    PROFILE_AVATARS.find((a) => a.id === profile.avatarId) ??
    PROFILE_AVATARS[0];

  return {
    profile,
    currentAvatar,
    cloudUser,
    syncStatus,
    authMessage,
    authIsError,
    pendingConfirmEmail,
    passwordRecoveryMode,
    signIn,
    signUp,
    resendConfirmation,
    resetPassword,
    updatePassword,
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
    setLatestMood,
    saveCareerResult,
    recordGameResult,
    resetProgress,
  };
}
