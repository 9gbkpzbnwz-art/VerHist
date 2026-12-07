import { useCallback, useEffect, useState } from 'react';
import { PROFILE_AVATARS } from '../data/avatars';
import type { QuizAttemptSummary, UserProfileState } from '../types';

const STORAGE_KEY = 'verhist_profile_v1';

const DEFAULT_STATE: UserProfileState = {
  name: 'Абітурієнт',
  avatarId: 'shevchenko',
  goalScore: 185,
  completedLessons: [],
  lessonScores: {},
  attempts: [],
  masteredMnemonics: [],
  seenDiagnosticIds: [],
  theme: 'light',
};

function loadInitialState(): UserProfileState {
  if (typeof window === 'undefined') return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<UserProfileState>;
    const validAvatar = PROFILE_AVATARS.some((a) => a.id === parsed.avatarId)
      ? (parsed.avatarId as string)
      : 'shevchenko';

    return {
      ...DEFAULT_STATE,
      ...parsed,
      avatarId: validAvatar,
      completedLessons: Array.isArray(parsed.completedLessons) ? parsed.completedLessons : [],
      lessonScores: parsed.lessonScores && typeof parsed.lessonScores === 'object' ? parsed.lessonScores : {},
      attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
      masteredMnemonics: Array.isArray(parsed.masteredMnemonics) ? parsed.masteredMnemonics : [],
      seenDiagnosticIds: Array.isArray(parsed.seenDiagnosticIds) ? parsed.seenDiagnosticIds : [],
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useUserProfile() {
  const [profile, setProfile] = useState<UserProfileState>(loadInitialState);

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
    setProfile((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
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
        attempt.lessonId && attempt.score / attempt.total >= 0.5 && !prev.completedLessons.includes(attempt.lessonId)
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
      return {
        ...prev,
        masteredMnemonics: exists
          ? prev.masteredMnemonics.filter((id) => id !== mnemonicId)
          : [...prev.masteredMnemonics, mnemonicId],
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
    setName,
    setAvatarId,
    setGoalScore,
    toggleTheme,
    toggleLessonCompleted,
    recordQuizAttempt,
    recordDiagnosticSeenIds,
    toggleMnemonicMastered,
    resetProgress,
  };
}
