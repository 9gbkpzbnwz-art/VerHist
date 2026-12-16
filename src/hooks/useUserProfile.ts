import { useCallback, useEffect, useRef, useState } from 'react';
import type { User as SupabaseAuthUser } from '@supabase/supabase-js';
import { PROFILE_AVATARS } from '../data/avatars';
import {
  loadAndMergeCloudProgress,
  mapSupabaseAuthError,
  mapSupabaseDbError,
  saveCloudProgress,
  supabase,
} from '../lib/supabase';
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
  email: string;
  password: string;
  confirmPassword: string;
  displayName?: string;
  website?: string;
  formStartedAt?: number;
}

export interface SignUpOutcome {
  ok: boolean;
  alreadyExists?: boolean;
  needsEmailConfirmation?: boolean;
}

function toAuthUser(sbUser: SupabaseAuthUser | null | undefined): AuthUser | null {
  if (!sbUser?.id) return null;
  const email = (sbUser.email || '').trim();
  const metaName =
    typeof sbUser.user_metadata?.display_name === 'string'
      ? sbUser.user_metadata.display_name.trim()
      : typeof sbUser.user_metadata?.full_name === 'string'
      ? sbUser.user_metadata.full_name.trim()
      : '';
  const displayName = metaName || (email ? email.split('@')[0] : 'Абітурієнт');
  return {
    id: sbUser.id,
    email,
    displayName,
  };
}

export function useUserProfile() {
  const [profile, setProfile] = useState<UserProfileState>(loadInitialState);
  const [cloudUser, setCloudUser] = useState<AuthUser | null>(null);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('local');
  const [authMessage, setAuthMessage] = useState<string>(
    'Увійди або зареєструйся за електронною поштою, щоб зберігати свій прогрес у Supabase.',
  );
  const [authIsError, setAuthIsError] = useState(false);

  const cloudQueueRef = useRef<Promise<void>>(Promise.resolve());
  const skipNextCloudSaveRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);
  const profileRef = useRef(profile);
  profileRef.current = profile;

  const cloudUserRef = useRef(cloudUser);
  cloudUserRef.current = cloudUser;

  const remoteQuizResultsRef = useRef<Record<string, unknown>>({});
  const remotePointsRef = useRef<number>(0);
  const remoteStreakRef = useRef<number>(0);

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

  const loadCloudProgress = useCallback(async (user: AuthUser, seedDisplayName?: string) => {
    setSyncStatus('syncing');
    setAuthIsError(false);
    setAuthMessage('Завантажуємо твій прогрес із Supabase...');

    try {
      const localSnapshot = profileRef.current;
      const result = await loadAndMergeCloudProgress(user.id, localSnapshot);
      remoteQuizResultsRef.current = result.remoteQuizResults;
      remotePointsRef.current = result.remotePoints;
      remoteStreakRef.current = result.remoteStreak;

      const merged = sanitizeProfileState({
        ...result.mergedProfile,
        name:
          result.mergedProfile.name !== 'Абітурієнт'
            ? result.mergedProfile.name
            : seedDisplayName || user.displayName || 'Абітурієнт',
      });

      let explicitTheme: string | null = null;
      try {
        explicitTheme = window.localStorage.getItem(THEME_EXPLICIT_KEY);
      } catch {
        // ignore
      }
      if (!explicitTheme) {
        merged.theme = 'dark';
      } else {
        merged.theme = explicitTheme === 'light' ? 'light' : 'dark';
      }

      const hasLocalActivity =
        localSnapshot.completedLessons.length > 0 ||
        localSnapshot.attempts.length > 0 ||
        localSnapshot.masteredMnemonics.length > 0 ||
        Boolean(localSnapshot.careerResult) ||
        Boolean(localSnapshot.gameStats?.gamesPlayed);

      if (hasLocalActivity || seedDisplayName) {
        await saveCloudProgress(
          user.id,
          merged,
          remoteQuizResultsRef.current,
          remotePointsRef.current,
          remoteStreakRef.current,
        );
      }

      skipNextCloudSaveRef.current = true;
      setProfile(merged);
      setSyncStatus('synced');
      setAuthIsError(false);
      setAuthMessage('Особистий прогрес синхронізовано з Supabase.');
    } catch (err) {
      console.error('loadCloudProgress error:', err);
      setSyncStatus('error');
      setAuthIsError(true);
      setAuthMessage(mapSupabaseDbError(err as { code?: string; message?: string }));
    }
  }, []);

  const saveProgressToServer = useCallback(
    async (snapshot: UserProfileState, targetUserId?: string) => {
      const uid = targetUserId || cloudUserRef.current?.id;
      if (!uid) return;
      await saveCloudProgress(
        uid,
        snapshot,
        remoteQuizResultsRef.current,
        remotePointsRef.current,
        remoteStreakRef.current,
      );
    },
    [],
  );

  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        const user = toAuthUser(data.session?.user);
        if (user) {
          setCloudUser(user);
          void loadCloudProgress(user);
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

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const nextUser = toAuthUser(session?.user);
      const prevId = cloudUserRef.current?.id;

      if (!nextUser) {
        if (prevId) {
          setCloudUser(null);
          setSyncStatus('local');
        }
        return;
      }

      setCloudUser(nextUser);
      if (prevId !== nextUser.id) {
        void loadCloudProgress(nextUser);
      }
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [loadCloudProgress]);

  useEffect(() => {
    if (!cloudUser) return;
    if (skipNextCloudSaveRef.current) {
      skipNextCloudSaveRef.current = false;
      return;
    }

    const snapshot = profile;
    const targetUid = cloudUser.id;
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      setSyncStatus('syncing');
      cloudQueueRef.current = cloudQueueRef.current
        .catch(() => {})
        .then(async () => {
          await saveProgressToServer(snapshot, targetUid);
          setSyncStatus('synced');
          setAuthIsError(false);
          setAuthMessage('Особистий прогрес синхронізовано з Supabase.');
        })
        .catch((err) => {
          console.error('cloudSave error:', err);
          setSyncStatus('error');
          setAuthIsError(true);
          setAuthMessage(mapSupabaseDbError(err as { code?: string; message?: string }));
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
    async (email: string, password: string): Promise<boolean> => {
      setAuthIsError(false);
      setAuthMessage('Перевіряємо пошту і пароль...');

      try {
        const cleanEmail = email.trim().toLowerCase();
        const { data, error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) {
          setAuthIsError(true);
          setAuthMessage(mapSupabaseAuthError(error));
          return false;
        }

        const user = toAuthUser(data.user);
        if (!user) {
          setAuthIsError(true);
          setAuthMessage('Supabase не повернув дані користувача.');
          return false;
        }

        setCloudUser(user);
        await loadCloudProgress(user);
        setAuthIsError(false);
        setAuthMessage(`Вітаємо, ${user.displayName || user.email}!`);
        return true;
      } catch (err) {
        setAuthIsError(true);
        setAuthMessage(
          mapSupabaseAuthError(err instanceof Error ? { message: err.message } : null),
        );
        return false;
      }
    },
    [loadCloudProgress],
  );

  const signUp = useCallback(
    async (params: SignUpParams): Promise<SignUpOutcome> => {
      setAuthIsError(false);
      setAuthMessage('Створюємо твій акаунт...');

      if (typeof params.website === 'string' && params.website.trim().length > 0) {
        setAuthIsError(true);
        setAuthMessage('Реєстрацію відхилено системою захисту.');
        return { ok: false };
      }

      if (
        typeof params.formStartedAt === 'number' &&
        Number.isFinite(params.formStartedAt) &&
        Date.now() - params.formStartedAt < 500
      ) {
        setAuthIsError(true);
        setAuthMessage('Перевір дані форми та спробуй ще раз.');
        return { ok: false };
      }

      const cleanEmail = params.email.trim().toLowerCase();
      const cleanDisplayName = params.displayName?.trim().slice(0, 60) || '';

      try {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password: params.password,
          options: {
            data: cleanDisplayName ? { display_name: cleanDisplayName } : undefined,
            emailRedirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
          },
        });

        if (error) {
          const msgLower = String(error.message || '').toLowerCase();
          setAuthIsError(true);
          setAuthMessage(mapSupabaseAuthError(error));
          return {
            ok: false,
            alreadyExists:
              msgLower.includes('already registered') || msgLower.includes('already exists'),
          };
        }

        if (Array.isArray(data.user?.identities) && data.user.identities.length === 0) {
          setAuthIsError(true);
          setAuthMessage('Акаунт із цією поштою вже існує. Спробуй увійти на вкладці «Увійти».');
          return { ok: false, alreadyExists: true };
        }

        const user = toAuthUser(data.user);
        if (!user) {
          setAuthIsError(true);
          setAuthMessage('Не вдалося створити акаунт у Supabase. Спробуйте ще раз.');
          return { ok: false };
        }

        if (!data.session) {
          setAuthIsError(false);
          setAuthMessage(
            'Акаунт створено! Перевір електронну пошту та перейди за посиланням у листі для підтвердження, а потім увійди.',
          );
          return { ok: false, needsEmailConfirmation: true };
        }

        setCloudUser(user);
        await loadCloudProgress(user, cleanDisplayName || undefined);
        setAuthIsError(false);
        setAuthMessage('Акаунт успішно створено та підключено до Supabase!');
        return { ok: true };
      } catch (err) {
        setAuthIsError(true);
        setAuthMessage(
          mapSupabaseAuthError(err instanceof Error ? { message: err.message } : null),
        );
        return { ok: false };
      }
    },
    [loadCloudProgress],
  );

  const resetPassword = useCallback(async (email: string): Promise<boolean> => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setAuthIsError(true);
      setAuthMessage('Спочатку введи електронну пошту, на яку зареєстровано акаунт.');
      return false;
    }

    setAuthIsError(false);
    setAuthMessage('Надсилаємо лист для скидання пароля...');
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: typeof window !== 'undefined' ? window.location.origin : undefined,
      });
      if (error) {
        setAuthIsError(true);
        setAuthMessage(mapSupabaseAuthError(error));
        return false;
      }
      setAuthIsError(false);
      setAuthMessage('Лист для відновлення пароля надіслано! Перевір вхідні та «Спам».');
      return true;
    } catch (err) {
      setAuthIsError(true);
      setAuthMessage(
        mapSupabaseAuthError(err instanceof Error ? { message: err.message } : null),
      );
      return false;
    }
  }, []);

  const signOut = useCallback(async () => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
      if (cloudUserRef.current) {
        await saveProgressToServer(profileRef.current, cloudUserRef.current.id).catch(() => {});
      }
    }
    await cloudQueueRef.current.catch(() => {});

    try {
      await supabase.auth.signOut();
    } catch {
      // Proceed to clear local session view regardless of transient network failure
    }

    const activeTheme = profileRef.current.theme;
    skipNextCloudSaveRef.current = true;
    remoteQuizResultsRef.current = {};
    remotePointsRef.current = 0;
    remoteStreakRef.current = 0;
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
  }, [saveProgressToServer]);

  const syncNow = useCallback(async () => {
    if (!cloudUser) return;
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
      setSyncStatus('syncing');
      try {
        await saveProgressToServer(profileRef.current, cloudUser.id);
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
    resetPassword,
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
