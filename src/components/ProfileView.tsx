import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  BrainCircuit,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Cloud,
  Compass,
  Flame,
  Gamepad2,
  History,
  Info,
  LogOut,
  Map as MapIcon,
  Moon,
  Play,
  RotateCcw,
  Sparkles,
  Sun,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  User,
} from 'lucide-react';
import { ATLAS_MAPS } from '../data/atlasMaps';
import { PROFILE_AVATARS } from '../data/avatars';
import { ERAS } from '../data/eras';
import { ALL_LESSONS } from '../data/lessons';
import { MNEMONICS } from '../data/mnemonics';
import { AvatarPortrait } from './AvatarPortrait';
import { PWAInstallButton } from './PWAInstallButton';
import type { LessonViewMode } from './LessonDetailView';
import type { CloudSyncStatus } from '../hooks/useUserProfile';
import type { AuthUser, ProfileAvatar, UserProfileState } from '../types';

interface ProfileViewProps {
  profile: UserProfileState;
  currentAvatar: ProfileAvatar;
  cloudUser: AuthUser | null;
  syncStatus: CloudSyncStatus;
  onOpenAuth: () => void;
  onSignOut: () => Promise<void>;
  onSetName: (name: string) => void;
  onSetAvatarId: (id: string) => void;
  onSetGoalScore: (score: number) => void;
  onToggleTheme: () => void;
  onResetProgress: () => void;
  onOpenLesson: (lessonId: string, initialMode?: LessonViewMode) => void;
  onOpenSimulator: () => void;
  onOpenAtlas: () => void;
}

function toLocalIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(base: Date, delta: number): Date {
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  next.setDate(next.getDate() + delta);
  return next;
}

function calculateStreak(studyDates: string[]): { currentStreak: number; bestStreak: number } {
  if (!studyDates.length) return { currentStreak: 0, bestStreak: 0 };
  const dateSet = new Set(studyDates);
  const today = new Date();
  const todayKey = toLocalIsoDate(today);
  const yesterdayKey = toLocalIsoDate(addDays(today, -1));

  let currentStreak = 0;
  let cursor = dateSet.has(todayKey) ? today : dateSet.has(yesterdayKey) ? addDays(today, -1) : null;
  if (cursor) {
    while (dateSet.has(toLocalIsoDate(cursor))) {
      currentStreak += 1;
      cursor = addDays(cursor, -1);
    }
  }

  const sorted = Array.from(dateSet).sort();
  let bestStreak = 0;
  let run = 0;
  let prevTime: number | null = null;
  for (const iso of sorted) {
    const [y, m, d] = iso.split('-').map(Number);
    if (!y || !m || !d) continue;
    const t = new Date(y, m - 1, d).getTime();
    if (prevTime !== null && Math.round((t - prevTime) / 86400000) === 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > bestStreak) bestStreak = run;
    prevTime = t;
  }

  return { currentStreak, bestStreak };
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  currentAvatar,
  cloudUser,
  syncStatus,
  onOpenAuth,
  onSignOut,
  onSetName,
  onSetAvatarId,
  onSetGoalScore,
  onToggleTheme,
  onResetProgress,
  onOpenLesson,
  onOpenSimulator,
  onOpenAtlas,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [selectedAttemptIdx, setSelectedAttemptIdx] = useState<number | null>(null);
  const [selectedDateIso, setSelectedDateIso] = useState<string>(() => toLocalIsoDate(new Date()));

  const stats = useMemo(() => {
    const topicLessons = ALL_LESSONS.filter((l) => l.kind === 'topic');
    const overviewLessons = ALL_LESSONS.filter((l) => l.kind === 'overview');
    const completedTopicsCount = topicLessons.filter((l) =>
      profile.completedLessons.includes(l.id),
    ).length;
    const completedOverviewsCount = overviewLessons.filter((l) =>
      profile.completedLessons.includes(l.id),
    ).length;
    const totalCompleted = profile.completedLessons.length;
    const completionPct = Math.round((totalCompleted / ALL_LESSONS.length) * 100);
    const topicsPct = Math.round((completedTopicsCount / topicLessons.length) * 100);

    const nextTopic =
      topicLessons.find((l) => !profile.completedLessons.includes(l.id)) ??
      ALL_LESSONS.find((l) => !profile.completedLessons.includes(l.id)) ??
      topicLessons[0];

    const totalQuestions = profile.attempts.reduce((acc, a) => acc + a.total, 0);
    const totalCorrect = profile.attempts.reduce((acc, a) => acc + a.score, 0);
    const avgAccuracy =
      totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

    const completedAtlasCount = (profile.atlasCompletedIds ?? []).length;
    const completedTasksCount =
      totalQuestions +
      profile.masteredMnemonics.length +
      completedAtlasCount +
      (profile.gameStats?.gamesPlayed ?? 0);

    const nmtScores = profile.attempts
      .filter((a) => a.mode === 'nmt' && typeof a.nmtScaleScore === 'number')
      .map((a) => a.nmtScaleScore as number);
    const bestNmtScore = nmtScores.length > 0 ? Math.max(...nmtScores) : null;

    // Topic-level real scores
    const scoredTopics = ALL_LESSONS.map((lesson) => {
      const scoreObj = profile.lessonScores[lesson.id];
      if (!scoreObj || scoreObj.total <= 0) return null;
      const pct = Math.round((scoreObj.best / scoreObj.total) * 100);
      return {
        lesson,
        best: scoreObj.best,
        total: scoreObj.total,
        attempts: scoreObj.attempts,
        pct,
      };
    }).filter((x): x is NonNullable<typeof x> => x !== null);

    const strongestTopics = [...scoredTopics]
      .sort((a, b) => b.pct - a.pct || b.attempts - a.attempts)
      .slice(0, 3);

    const weakestTopics = [...scoredTopics]
      .sort((a, b) => a.pct - b.pct || a.attempts - b.attempts)
      .slice(0, 4);

    const repeatTopics = [...scoredTopics]
      .filter((item) => item.pct < 80)
      .sort((a, b) => a.pct - b.pct)
      .slice(0, 4);

    // Per-era breakdown
    const eraStats = ERAS.map((era) => {
      const eraLessons = ALL_LESSONS.filter((l) => l.eraId === era.id);
      const completedInEra = eraLessons.filter((l) =>
        profile.completedLessons.includes(l.id),
      ).length;

      let correct = 0;
      let total = 0;
      for (const attempt of profile.attempts) {
        if (attempt.eraBreakdown && attempt.eraBreakdown[era.id]) {
          correct += attempt.eraBreakdown[era.id].correct;
          total += attempt.eraBreakdown[era.id].total;
        } else if (attempt.lessonId) {
          const l = ALL_LESSONS.find((item) => item.id === attempt.lessonId);
          if (l && l.eraId === era.id) {
            correct += attempt.score;
            total += attempt.total;
          }
        }
      }

      const lessonPct = Math.round((completedInEra / Math.max(1, eraLessons.length)) * 100);
      const accuracyPct = total > 0 ? Math.round((correct / total) * 100) : null;
      return {
        era,
        completedInEra,
        lessonTotal: eraLessons.length,
        lessonPct,
        accuracyPct,
      };
    });

    // Chronological trend for up to 10 most recent attempts
    const chronologicalAttempts = [...profile.attempts]
      .slice(0, 10)
      .reverse()
      .map((a) => ({
        ...a,
        pct: Math.round((a.score / Math.max(1, a.total)) * 100),
      }));

    const { currentStreak, bestStreak } = calculateStreak(profile.studyDates ?? []);

    // Personalized recommendations from real user data
    const recommendations: Array<{
      id: string;
      title: string;
      reason: string;
      actionLabel: string;
      onClick: () => void;
    }> = [];

    if (repeatTopics.length > 0) {
      const lowest = repeatTopics[0];
      recommendations.push({
        id: 'repeat-lowest',
        title: `Повторити: ${lowest.lesson.title}`,
        reason: `Поточний найкращий результат ${lowest.pct}% (${lowest.best}/${lowest.total}). Закріпіть конспект і перепройдіть тест.`,
        actionLabel: 'Відкрити конспект',
        onClick: () => onOpenLesson(lowest.lesson.id, 'notes'),
      });
    } else if (nextTopic) {
      recommendations.push({
        id: 'next-topic',
        title: `Наступна тема: ${nextTopic.title}`,
        reason: `Опрацьовано ${completedTopicsCount} із ${topicLessons.length} тем програми НМТ. Продовжуйте рухатися послідовно.`,
        actionLabel: 'Вивчати тему',
        onClick: () => onOpenLesson(nextTopic.id, 'notes'),
      });
    }

    const lowEra = [...eraStats]
      .sort((a, b) => (a.accuracyPct ?? a.lessonPct) - (b.accuracyPct ?? b.lessonPct))[0];
    if (lowEra) {
      const targetLesson =
        ALL_LESSONS.find(
          (l) => l.eraId === lowEra.era.id && !profile.completedLessons.includes(l.id),
        ) ?? ALL_LESSONS.find((l) => l.eraId === lowEra.era.id);
      if (targetLesson) {
        recommendations.push({
          id: 'weak-era',
          title: `Підсилити період: ${lowEra.era.shortTitle}`,
          reason:
            lowEra.accuracyPct !== null
              ? `Точність у періоді — ${lowEra.accuracyPct}%. Рекомендуємо повторити «${targetLesson.title}».`
              : `Пройдено ${lowEra.completedInEra} із ${lowEra.lessonTotal} уроків періоду.`,
          actionLabel: 'Перейти до уроку',
          onClick: () => onOpenLesson(targetLesson.id, 'notes'),
        });
      }
    }

    const totalAtlasTasks = ATLAS_MAPS.reduce((acc, m) => acc + m.locateTasks.length, 0);
    if (completedAtlasCount < totalAtlasTasks) {
      recommendations.push({
        id: 'atlas-practice',
        title: 'Картографічна підготовка в Атласі',
        reason: `Виконано ${completedAtlasCount} із ${totalAtlasTasks} завдань на історичних картах. Карти регулярно трапляються в тестах НМТ.`,
        actionLabel: 'Відкрити Атлас',
        onClick: onOpenAtlas,
      });
    } else if (profile.attempts.filter((a) => a.mode === 'nmt').length === 0) {
      recommendations.push({
        id: 'try-nmt',
        title: 'Скласти пробний НМТ на шкалу 100–200',
        reason: `Ваша ціль — ${profile.goalScore} балів. Пройдіть симуляцію повного тесту, щоб виміряти реальний рівень.`,
        actionLabel: 'До симулятора НМТ',
        onClick: onOpenSimulator,
      });
    }

    const achievements = [
      {
        id: 'first-lesson',
        title: 'Перший крок у літопис',
        description: 'Опрацювати хоча б 1 тему програми НМТ',
        unlocked: completedTopicsCount >= 1,
      },
      {
        id: 'ten-topics',
        title: 'Знавець третини курсу',
        description: 'Завершити щонайменше 10 тем з 32',
        unlocked: completedTopicsCount >= 10,
      },
      {
        id: 'first-nmt',
        title: 'Випробування НМТ',
        description: 'Скласти повний або пробний тест',
        unlocked: profile.attempts.length >= 1,
      },
      {
        id: 'accuracy-80',
        title: 'Аристократична точність',
        description: 'Досягти 80%+ правильних відповідей',
        unlocked: profile.attempts.length >= 1 && avgAccuracy >= 80,
      },
      {
        id: 'dates-master',
        title: 'Хронолог',
        description: 'Засвоїти 15 або більше історичних дат',
        unlocked: profile.masteredMnemonics.length >= 15,
      },
      {
        id: 'atlas-explorer',
        title: 'Історичний картограф',
        description: 'Виконати щонайменше 5 завдань в інтерактивному атласі',
        unlocked: completedAtlasCount >= 5,
      },
    ];

    return {
      topicTotal: topicLessons.length,
      completedTopicsCount,
      completedOverviewsCount,
      totalCompleted,
      completionPct,
      topicsPct,
      nextTopic,
      totalTests: profile.attempts.length,
      totalCorrect,
      totalQuestions,
      completedTasksCount,
      completedAtlasCount,
      totalAtlasTasks,
      avgAccuracy,
      bestNmtScore,
      strongestTopics,
      weakestTopics,
      repeatTopics,
      eraStats,
      chronologicalAttempts,
      currentStreak,
      bestStreak,
      recommendations,
      achievements,
    };
  }, [profile, onOpenLesson, onOpenAtlas, onOpenSimulator]);

  // 84-day (12 weeks) study calendar grid ending today
  const calendarData = useMemo(() => {
    const today = new Date();
    const studySet = new Set(profile.studyDates ?? []);
    const activityCounts: Record<string, number> = {};
    for (const item of profile.activityLog ?? []) {
      const d = item.at.slice(0, 10);
      activityCounts[d] = (activityCounts[d] ?? 0) + 1;
    }

    const days: Array<{ iso: string; dateObj: Date; studied: boolean; count: number; isToday: boolean }> = [];
    for (let i = 83; i >= 0; i -= 1) {
      const d = addDays(today, -i);
      const iso = toLocalIsoDate(d);
      const studied = studySet.has(iso);
      days.push({
        iso,
        dateObj: d,
        studied,
        count: activityCounts[iso] ?? (studied ? 1 : 0),
        isToday: i === 0,
      });
    }

    // Group into 12 columns of 7 days (Mon-Sun aligned visually with pad if needed)
    const weeks: Array<typeof days> = [];
    for (let i = 0; i < days.length; i += 7) {
      weeks.push(days.slice(i, i + 7));
    }

    const activeDaysLast30 = days.slice(-30).filter((d) => d.studied).length;
    return { days, weeks, activeDaysLast30, studySet, activityCounts };
  }, [profile.studyDates, profile.activityLog]);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await onSignOut();
    } finally {
      setSigningOut(false);
    }
  };

  const displayUserName =
    profile.name.trim() || cloudUser?.displayName || cloudUser?.username || 'Абітурієнт';

  const activeAttempt =
    selectedAttemptIdx !== null && stats.chronologicalAttempts[selectedAttemptIdx]
      ? stats.chronologicalAttempts[selectedAttemptIdx]
      : stats.chronologicalAttempts[stats.chronologicalAttempts.length - 1] ?? null;

  const selectedDayActivities = (profile.activityLog ?? []).filter((item) =>
    item.at.startsWith(selectedDateIso),
  );
  const selectedDayStudied = calendarData.studySet.has(selectedDateIso);

  const ringRadius = 42;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCirc - (stats.topicsPct / 100) * ringCirc;

  return (
    <div className="space-y-7 vh-reveal">
      {/* 1. Header Personal Cabinet + Prominent Continue Learning CTA */}
      <section className="rounded-[24px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 sm:p-8 vh-shadow space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <AvatarPortrait
              avatar={currentAvatar}
              sizeClass="w-18 h-18 sm:w-22 sm:h-22"
              showAuthenticityCaption
            />
            <div className="space-y-1.5 min-w-0">
              <p className="text-xs font-semibold text-[#718096] dark:text-[#b4bfd0] truncate">
                {cloudUser
                  ? `Особистий кабінет · @${cloudUser.username}`
                  : `Гостьовий кабінет · Наставник ${currentAvatar.name}`}
              </p>
              <h1 className="font-display text-2xl sm:text-[30px] font-bold text-[#101b2d] dark:text-[#fffdf8] truncate">
                {displayUserName}
              </h1>
              <p className="text-sm text-[#82632c] dark:text-[#d6ad62] italic">
                «{currentAvatar.motto}»
              </p>
              <p className="text-[11px] text-[#718096] dark:text-[#9cb0c9] flex items-start gap-1.5">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#82632c] dark:text-[#d6ad62]" />
                <span>{currentAvatar.authenticityNote}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-sm font-bold hover:brightness-110 transition-all min-h-[44px] max-w-full"
            >
              <Cloud className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {cloudUser
                  ? syncStatus === 'syncing'
                    ? 'Синхронізація...'
                    : `Акаунт @${cloudUser.username}`
                  : 'Увійти / Реєстрація'}
              </span>
            </button>

            {cloudUser && (
              <button
                type="button"
                disabled={signingOut}
                onClick={handleSignOut}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#b85c52]/60 text-[#b85c52] dark:text-[#f29d93] text-sm font-semibold hover:bg-[#b85c52]/10 transition-colors min-h-[44px] disabled:opacity-60"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>{signingOut ? 'Вихід...' : 'Вийти'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f1eadc] dark:bg-[#192840] text-sm font-semibold text-[#101b2d] dark:text-[#efe7d8] hover:brightness-95 transition-all min-h-[44px] whitespace-nowrap shrink-0"
            >
              {profile.theme === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-[#d6ad62]" />
                  <span>Світла тема</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-[#101b2d]" />
                  <span>Темна тема</span>
                </>
              )}
            </button>
            <PWAInstallButton />
          </div>
        </div>

        {/* Big "Continue Learning" Action Banner */}
        {stats.nextTopic && (
          <div className="rounded-[18px] vh-hero-gradient text-white p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border border-[#d6ad62]/30">
            <div className="space-y-1 min-w-0">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#d6ad62]">
                Наступна незавершена тема ·{' '}
                {stats.nextTopic.kind === 'topic'
                  ? `Тема ${stats.nextTopic.number}`
                  : `Огляд ${stats.nextTopic.number}`}
              </p>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white truncate">
                {stats.nextTopic.title}
              </h2>
              <p className="text-xs sm:text-sm text-[#d3dbe6] line-clamp-1">
                {stats.nextTopic.timeframe} · Конспект, аудіолекція та 24 тести у форматі НМТ
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenLesson(stats.nextTopic!.id, 'notes')}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#d6ad62] text-[#101b2d] text-sm sm:text-base font-extrabold hover:brightness-105 active:scale-[0.99] transition-all min-h-[48px] whitespace-nowrap shrink-0 shadow-[0_6px_18px_rgba(0,0,0,0.24)]"
            >
              <Play className="w-4 h-4 fill-current shrink-0" />
              <span>Продовжити навчання</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        )}
      </section>

      {/* 2. Real Core Metrics Grid */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="rounded-[18px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-4 sm:p-5 space-y-1.5 vh-shadow">
          <div className="flex items-center justify-between text-xs text-[#718096] dark:text-[#b4bfd0]">
            <span>Загальний прогрес</span>
            <Award className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
          </div>
          <p className="font-display text-2xl sm:text-[28px] font-bold text-[#101b2d] dark:text-[#fffdf8] tabular-nums">
            {stats.completionPct}%
          </p>
          <p className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
            {stats.totalCompleted} із {ALL_LESSONS.length} уроків
          </p>
        </div>

        <div className="rounded-[18px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-4 sm:p-5 space-y-1.5 vh-shadow">
          <div className="flex items-center justify-between text-xs text-[#718096] dark:text-[#b4bfd0]">
            <span>Завершено тем</span>
            <BookOpen className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
          </div>
          <p className="font-display text-2xl sm:text-[28px] font-bold text-[#101b2d] dark:text-[#fffdf8] tabular-nums">
            {stats.completedTopicsCount}/{stats.topicTotal}
          </p>
          <p className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
            Оглядів: {stats.completedOverviewsCount}/6
          </p>
        </div>

        <div className="rounded-[18px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-4 sm:p-5 space-y-1.5 vh-shadow">
          <div className="flex items-center justify-between text-xs text-[#718096] dark:text-[#b4bfd0]">
            <span>Виконано завдань</span>
            <ClipboardCheck className="w-4 h-4 text-[#477b62] dark:text-[#78d2a4]" />
          </div>
          <p className="font-display text-2xl sm:text-[28px] font-bold text-[#101b2d] dark:text-[#fffdf8] tabular-nums">
            {stats.completedTasksCount}
          </p>
          <p className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
            Тести, дати, карти та ігри
          </p>
        </div>

        <div className="rounded-[18px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-4 sm:p-5 space-y-1.5 vh-shadow">
          <div className="flex items-center justify-between text-xs text-[#718096] dark:text-[#b4bfd0]">
            <span>Середній тест</span>
            <Target className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
          </div>
          <p className="font-display text-2xl sm:text-[28px] font-bold text-[#101b2d] dark:text-[#fffdf8] tabular-nums">
            {stats.totalTests > 0 ? `${stats.avgAccuracy}%` : '—'}
          </p>
          <p className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
            {stats.bestNmtScore !== null
              ? `Рекорд НМТ: ${stats.bestNmtScore} б.`
              : `Спроб: ${stats.totalTests}`}
          </p>
        </div>

        <div className="col-span-2 lg:col-span-1 rounded-[18px] border border-[#d6ad62]/60 bg-[#fbf5e8] dark:bg-[#18263d] p-4 sm:p-5 space-y-1.5 vh-shadow">
          <div className="flex items-center justify-between text-xs text-[#82632c] dark:text-[#d6ad62] font-semibold">
            <span>Днів поспіль</span>
            <Flame className="w-4 h-4 text-[#d68242] dark:text-[#e4c783]" />
          </div>
          <p className="font-display text-2xl sm:text-[28px] font-bold text-[#101b2d] dark:text-[#fffdf8] tabular-nums">
            {stats.currentStreak}
          </p>
          <p className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
            Рекорд серії: {stats.bestStreak} дн.
          </p>
        </div>
      </section>

      {/* 3. "Мій прогрес": Animated SVG Charts & Diagrams */}
      <section className="rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 space-y-6 vh-shadow">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#82632c] dark:text-[#d6ad62]">
              Мій прогрес
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
              Діаграми підготовки до НМТ
            </h2>
          </div>
          <span className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
            Ціль: {profile.goalScore} балів · Дати: {profile.masteredMnemonics.length}/{MNEMONICS.length} · Атлас: {stats.completedAtlasCount}/{stats.totalAtlasTasks}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Radial Readiness + Era Animated Bar Chart */}
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-[18px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="relative w-28 h-28 shrink-0 flex items-center justify-center mx-auto sm:mx-0">
                <svg viewBox="0 0 104 104" className="w-full h-full -rotate-90">
                  <circle
                    cx="52"
                    cy="52"
                    r={ringRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="9"
                    className="text-[#e7decb] dark:text-[#1e2f4a]"
                  />
                  <circle
                    cx="52"
                    cy="52"
                    r={ringRadius}
                    fill="none"
                    stroke="url(#vhRingGold)"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringDashOffset}
                    className="transition-all duration-700 ease-out"
                  />
                  <defs>
                    <linearGradient id="vhRingGold" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#b68a42" />
                      <stop offset="100%" stopColor="#e4c783" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-display text-xl font-bold text-[#101b2d] dark:text-[#fffdf8] tabular-nums">
                    {stats.topicsPct}%
                  </span>
                  <span className="text-[10px] text-[#718096] dark:text-[#b4bfd0]">
                    32 тем
                  </span>
                </div>
              </div>

              <div className="space-y-2 flex-1 min-w-0">
                <h3 className="font-display text-base sm:text-lg font-bold text-[#101b2d] dark:text-[#fffdf8]">
                  Готовність курсу за 6 історичними епохами
                </h3>
                <p className="text-xs sm:text-sm text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                  Смужки показують фактичну точність у тестах періоду (або відсоток пройдених уроків, якщо тести періоду ще не складено).
                </p>
              </div>
            </div>

            <div className="space-y-3.5">
              {stats.eraStats.map((item) => {
                const value = item.accuracyPct !== null ? item.accuracyPct : item.lessonPct;
                const barColor =
                  item.accuracyPct === null
                    ? 'vh-gold-bar'
                    : item.accuracyPct >= 75
                    ? 'bg-[#477b62]'
                    : item.accuracyPct >= 50
                    ? 'vh-gold-bar'
                    : 'bg-[#b85c52]';
                return (
                  <div key={item.era.id} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
                      <span className="font-semibold text-[#101b2d] dark:text-[#fffdf8]">
                        {item.era.shortTitle}
                      </span>
                      <span className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
                        Уроки: {item.completedInEra}/{item.lessonTotal}
                        {item.accuracyPct !== null ? ` · Точність: ${item.accuracyPct}%` : ''}
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-[#eee8dc] dark:bg-[#1c2c44] overflow-hidden">
                      <div
                        className={`h-full rounded-full vh-bar-fill transition-all duration-500 ${barColor}`}
                        style={{ width: `${Math.max(value > 0 ? 4 : 0, value)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Real Chronological Quiz Trend SVG Chart */}
          <div className="lg:col-span-5 rounded-[18px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
                <span>Динаміка результатів тестів</span>
              </h3>
              <span className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
                {stats.chronologicalAttempts.length > 0
                  ? `Останні ${stats.chronologicalAttempts.length}`
                  : 'Немає спроб'}
              </span>
            </div>

            {stats.chronologicalAttempts.length === 0 ? (
              <div className="py-8 text-center space-y-3">
                <p className="text-sm text-[#526075] dark:text-[#b4bfd0]">
                  Тут з’явиться графік вашої точності після першого пройденого тесту уроку, діагностики чи атласу.
                </p>
                <button
                  type="button"
                  onClick={onOpenSimulator}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-xs font-bold hover:brightness-110 transition-all min-h-[40px]"
                >
                  <span>Пройти перший тест</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <>
                <div className="w-full overflow-hidden">
                  <svg viewBox="0 0 320 150" className="w-full h-40 overflow-visible">
                    {/* Horizontal reference lines */}
                    {[0, 50, 100].map((mark) => {
                      const y = 122 - (mark / 100) * 100;
                      return (
                        <g key={mark}>
                          <line
                            x1="28"
                            y1={y}
                            x2="306"
                            y2={y}
                            stroke="currentColor"
                            strokeDasharray="3 3"
                            className="text-[#ded4c2] dark:text-[#233450]"
                          />
                          <text
                            x="22"
                            y={y + 4}
                            textAnchor="end"
                            className="fill-[#718096] dark:fill-[#9cb0c9] text-[10px]"
                          >
                            {mark}%
                          </text>
                        </g>
                      );
                    })}

                    {(() => {
                      const pts = stats.chronologicalAttempts.map((a, idx) => {
                        const count = stats.chronologicalAttempts.length;
                        const x =
                          count === 1 ? 167 : 38 + (idx / (count - 1)) * 258;
                        const y = 122 - (a.pct / 100) * 100;
                        return { x, y, a, idx };
                      });

                      const polyPoints = pts.map((p) => `${p.x},${p.y}`).join(' ');
                      const areaPath =
                        pts.length > 1
                          ? `M ${pts[0].x},122 L ${pts.map((p) => `${p.x},${p.y}`).join(' L ')} L ${pts[pts.length - 1].x},122 Z`
                          : '';

                      return (
                        <>
                          {areaPath && (
                            <path
                              d={areaPath}
                              fill="url(#vhTrendFill)"
                              opacity="0.35"
                            />
                          )}
                          {pts.length > 1 && (
                            <polyline
                              fill="none"
                              stroke="#d6ad62"
                              strokeWidth="2.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              points={polyPoints}
                            />
                          )}
                          <defs>
                            <linearGradient id="vhTrendFill" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#d6ad62" stopOpacity="0.65" />
                              <stop offset="100%" stopColor="#d6ad62" stopOpacity="0" />
                            </linearGradient>
                          </defs>
                          {pts.map(({ x, y, a, idx }) => {
                            const isSelected = activeAttempt?.id === a.id;
                            return (
                              <g
                                key={a.id}
                                onClick={() => setSelectedAttemptIdx(idx)}
                                className="cursor-pointer"
                              >
                                <circle
                                  cx={x}
                                  cy={y}
                                  r={isSelected ? 6 : 4.5}
                                  className="fill-[#101b2d] dark:fill-[#d6ad62] stroke-[#d6ad62] dark:stroke-[#101b2d]"
                                  strokeWidth="2"
                                />
                              </g>
                            );
                          })}
                        </>
                      );
                    })()}
                  </svg>
                </div>

                {activeAttempt && (
                  <div className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[#101b2d] dark:text-[#fffdf8] truncate">
                        {activeAttempt.title}
                      </span>
                      <span className="font-mono-num font-bold text-[#82632c] dark:text-[#d6ad62] shrink-0">
                        {activeAttempt.score}/{activeAttempt.total} ({activeAttempt.pct}%)
                      </span>
                    </div>
                    <p className="text-[#718096] dark:text-[#b4bfd0] tabular-nums">
                      {new Date(activeAttempt.completedAt).toLocaleDateString('uk-UA')}
                      {activeAttempt.nmtScaleScore
                        ? ` · Шкала НМТ: ${activeAttempt.nmtScaleScore}`
                        : ''}
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </section>

      {/* 4. Strongest & Weakest Topics + "Що варто повторити?" */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 space-y-4 vh-shadow">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#477b62] dark:text-[#78d2a4]" />
              <span>Найсильніші та найслабші теми</span>
            </h2>
          </div>

          {stats.strongestTopics.length === 0 ? (
            <p className="text-sm text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
              Пройдіть тести принаймні в одній темі, щоб кабінет визначив ваші сильні теми та теми для підсилення на основі реальних балів.
            </p>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#477b62] dark:text-[#78d2a4]">
                  Найсильніші результати
                </p>
                {stats.strongestTopics.map((item) => (
                  <button
                    key={`strong-${item.lesson.id}`}
                    type="button"
                    onClick={() => onOpenLesson(item.lesson.id, 'notes')}
                    className="w-full text-left rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] p-3 flex items-center justify-between gap-3 hover:border-[#477b62] transition-colors"
                  >
                    <span className="text-sm font-semibold text-[#101b2d] dark:text-[#fffdf8] truncate">
                      {item.lesson.kind === 'topic' ? `Тема ${item.lesson.number}. ` : ''}
                      {item.lesson.title}
                    </span>
                    <span className="font-mono-num text-xs font-bold text-[#477b62] dark:text-[#78d2a4] shrink-0">
                      {item.pct}% ({item.best}/{item.total})
                    </span>
                  </button>
                ))}
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#b85c52] dark:text-[#f29d93]">
                  Потребують уваги
                </p>
                {stats.weakestTopics.map((item) => (
                  <button
                    key={`weak-${item.lesson.id}`}
                    type="button"
                    onClick={() => onOpenLesson(item.lesson.id, 'notes')}
                    className="w-full text-left rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] p-3 flex items-center justify-between gap-3 hover:border-[#b85c52] transition-colors"
                  >
                    <span className="text-sm font-semibold text-[#101b2d] dark:text-[#fffdf8] truncate">
                      {item.lesson.kind === 'topic' ? `Тема ${item.lesson.number}. ` : ''}
                      {item.lesson.title}
                    </span>
                    <span className="font-mono-num text-xs font-bold text-[#b85c52] dark:text-[#f29d93] shrink-0">
                      {item.pct}% ({item.best}/{item.total})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* "Що варто повторити?" */}
        <div className="lg:col-span-6 rounded-[20px] border border-[#d6ad62]/80 bg-[#fbf5e8] dark:bg-[#1a2840] p-6 space-y-4 vh-shadow">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
              <TrendingDown className="w-5 h-5 text-[#82632c] dark:text-[#d6ad62]" />
              <span>Що варто повторити?</span>
            </h2>
            <span className="text-xs text-[#82632c] dark:text-[#d6ad62] font-semibold">
              Поріг повторення &lt; 80%
            </span>
          </div>

          {stats.repeatTopics.length === 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-[#243044] dark:text-[#e5dec9] leading-relaxed">
                {stats.totalTests === 0
                  ? 'Поки що немає тем із низькими балами. Почніть із перших тем курсу або складіть діагностику, щоб система підказала прогалини.'
                  : 'Усі перевірені вами теми мають результат 80% і вище. Продовжуйте вивчати нові теми або перевірте знання на картах в Атласі.'}
              </p>
              {stats.nextTopic && (
                <button
                  type="button"
                  onClick={() => onOpenLesson(stats.nextTopic!.id, 'quiz')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-xs font-bold hover:brightness-110 transition-all min-h-[42px]"
                >
                  <span>Пройти тест наступної теми</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {stats.repeatTopics.map((item) => (
                <div
                  key={`repeat-${item.lesson.id}`}
                  className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="font-display text-sm font-bold text-[#101b2d] dark:text-[#fffdf8] truncate">
                      {item.lesson.kind === 'topic' ? `Тема ${item.lesson.number}. ` : ''}
                      {item.lesson.title}
                    </p>
                    <p className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
                      Результат: {item.best}/{item.total} ({item.pct}%) · Спроб: {item.attempts}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenLesson(item.lesson.id, 'notes')}
                      className="px-3 py-2 rounded-lg border border-[#e9e1d3] dark:border-[#2a3b58] text-xs font-semibold text-[#101b2d] dark:text-[#efe7d8] hover:border-[#d6ad62] min-h-[36px]"
                    >
                      Конспект
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenLesson(item.lesson.id, 'quiz')}
                      className="px-3 py-2 rounded-lg bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-xs font-bold hover:brightness-110 min-h-[36px]"
                    >
                      Перескласти
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 5. Study Calendar + Personal Recommendations */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Interactive 84-day Study Calendar */}
        <div className="lg:col-span-6 rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 space-y-4 vh-shadow">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-[#82632c] dark:text-[#d6ad62]" />
              <span>Календар навчання (12 тижнів)</span>
            </h2>
            <span className="text-xs font-semibold text-[#82632c] dark:text-[#d6ad62] tabular-nums">
              За 30 днів: {calendarData.activeDaysLast30} актив. дн.
            </span>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="grid grid-cols-12 gap-1.5 min-w-[300px]">
              {calendarData.weeks.map((week, wIdx) => (
                <div key={wIdx} className="grid grid-rows-7 gap-1.5">
                  {week.map((day) => {
                    const isSelected = selectedDateIso === day.iso;
                    const colorClass = day.studied
                      ? day.count >= 3
                        ? 'bg-[#b68a42] dark:bg-[#d6ad62]'
                        : 'bg-[#d6ad62]/70 dark:bg-[#99783a]'
                      : 'bg-[#eee7d8] dark:bg-[#1a273e]';
                    return (
                      <button
                        key={day.iso}
                        type="button"
                        onClick={() => setSelectedDateIso(day.iso)}
                        title={`${day.dateObj.toLocaleDateString('uk-UA')}: ${
                          day.studied ? `${day.count} активностей` : 'без занять'
                        }`}
                        className={`w-full aspect-square rounded-[4px] transition-transform hover:scale-110 ${colorClass} ${
                          isSelected
                            ? 'ring-2 ring-[#101b2d] dark:ring-white'
                            : day.isToday
                            ? 'ring-1 ring-[#82632c] dark:ring-[#d6ad62]'
                            : ''
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#718096] dark:text-[#b4bfd0]">
            <span>Менше активності</span>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-[3px] bg-[#eee7d8] dark:bg-[#1a273e] inline-block" />
              <span className="w-3 h-3 rounded-[3px] bg-[#d6ad62]/70 dark:bg-[#99783a] inline-block" />
              <span className="w-3 h-3 rounded-[3px] bg-[#b68a42] dark:bg-[#d6ad62] inline-block" />
            </div>
            <span>Більше активності</span>
          </div>

          <div className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] p-3.5 text-xs space-y-1">
            <p className="font-bold text-[#101b2d] dark:text-[#fffdf8]">
              Обрана дата:{' '}
              {new Date(`${selectedDateIso}T12:00:00`).toLocaleDateString('uk-UA', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
            <p className="text-[#526075] dark:text-[#b4bfd0]">
              {selectedDayActivities.length > 0
                ? `Зафіксовано подій: ${selectedDayActivities.length} — ${selectedDayActivities
                    .slice(0, 2)
                    .map((a) => a.title)
                    .join('; ')}`
                : selectedDayStudied
                ? 'Ви займалися цього дня.'
                : 'Цього дня навчальна активність не зафіксована.'}
            </p>
          </div>
        </div>

        {/* Personalized Recommendations */}
        <div className="lg:col-span-6 rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 space-y-4 vh-shadow">
          <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#82632c] dark:text-[#d6ad62]" />
            <span>Персональні рекомендації</span>
          </h2>

          <div className="space-y-3">
            {stats.recommendations.map((rec) => (
              <div
                key={rec.id}
                className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <p className="font-display text-sm font-bold text-[#101b2d] dark:text-[#fffdf8]">
                    {rec.title}
                  </p>
                  <p className="text-xs text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                    {rec.reason}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={rec.onClick}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-xs font-bold hover:brightness-110 transition-all whitespace-nowrap shrink-0 min-h-[38px]"
                >
                  <span>{rec.actionLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Learning Activity History */}
      <section className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 space-y-4 vh-shadow">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
            <History className="w-5 h-5 text-[#82632c] dark:text-[#d6ad62]" />
            <span>Історія навчальної активності</span>
          </h2>
          <span className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
            Останні {Math.min(12, (profile.activityLog ?? []).length)} записів
          </span>
        </div>

        {(profile.activityLog ?? []).length === 0 ? (
          <p className="text-sm text-[#718096] dark:text-[#b4bfd0]">
            Історія з’явиться автоматично, щойно ви позначите вивчену тему, складете тест, виконаєте завдання на карті або закріпите дату.
          </p>
        ) : (
          <div className="divide-y divide-[#e9e1d3] dark:divide-[#2a3b58]">
            {(profile.activityLog ?? []).slice(0, 12).map((item) => {
              const Icon =
                item.type === 'quiz'
                  ? ClipboardCheck
                  : item.type === 'atlas'
                  ? MapIcon
                  : item.type === 'mnemonic'
                  ? BrainCircuit
                  : item.type === 'game'
                  ? Gamepad2
                  : BookOpen;
              return (
                <div
                  key={item.id}
                  className="py-3 flex items-start sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#f1eadc] dark:bg-[#192840] text-[#82632c] dark:text-[#d6ad62] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#101b2d] dark:text-[#fffdf8] truncate">
                        {item.title}
                      </p>
                      {item.detail && (
                        <p className="text-xs text-[#718096] dark:text-[#b4bfd0] truncate">
                          {item.detail}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums whitespace-nowrap shrink-0">
                    {new Date(item.at).toLocaleDateString('uk-UA', {
                      day: '2-digit',
                      month: '2-digit',
                    })}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 7. Personal Achievements */}
      <section className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 space-y-4 vh-shadow">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#82632c] dark:text-[#d6ad62]" />
            <span>Особисті навчальні досягнення</span>
          </h2>
          <span className="text-xs font-semibold text-[#82632c] dark:text-[#d6ad62] tabular-nums">
            {stats.achievements.filter((a) => a.unlocked).length}/{stats.achievements.length} відкрито
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {stats.achievements.map((item) => (
            <div
              key={item.id}
              className={`rounded-[16px] border p-4 space-y-1.5 transition-colors ${
                item.unlocked
                  ? 'border-[#d6ad62] bg-[#fbf5e8] dark:bg-[#1b2b44]'
                  : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/30 dark:bg-[#0e1726]/70 opacity-75'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-sm font-bold text-[#101b2d] dark:text-[#fffdf8]">
                  {item.title}
                </p>
                {item.unlocked && (
                  <CheckCircle2 className="w-4 h-4 text-[#477b62] dark:text-[#78d2a4] shrink-0" />
                )}
              </div>
              <p className="text-xs text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 8. Audited Historical Avatar Picker */}
      <section className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 space-y-4 vh-shadow">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#82632c] dark:text-[#d6ad62]" />
            <span>Історичний аватар профілю та автентичність портретів</span>
          </h2>
          <p className="text-sm text-[#718096] dark:text-[#b4bfd0]">
            Портрети нижче — автентичні архівні світлини й гравюри (Т. Шевченко, Б. Хмельницький, Леся Українка, І. Франко) та наукові й художні реконструкції доби Русі (Ольга, Ярослав Мудрий).
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PROFILE_AVATARS.map((avatar) => {
            const isSelected = profile.avatarId === avatar.id;
            return (
              <button
                key={avatar.id}
                type="button"
                onClick={() => onSetAvatarId(avatar.id)}
                className={`text-left rounded-[16px] border p-4 flex items-start gap-3.5 transition-all min-h-[104px] ${
                  isSelected
                    ? 'border-[#d6ad62] border-2 bg-[#fbf5e8] dark:bg-[#1b2b44]'
                    : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0e1726] hover:border-[#d6ad62]'
                }`}
              >
                <AvatarPortrait
                  avatar={avatar}
                  sizeClass="w-14 h-14"
                  showAuthenticityCaption
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-sm font-bold text-[#101b2d] dark:text-[#fffdf8] truncate">
                      {avatar.name}
                    </p>
                    {isSelected && (
                      <Check className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-[#82632c] dark:text-[#d6ad62] truncate">
                    {avatar.era}
                  </p>
                  <p className="text-[11px] text-[#526075] dark:text-[#b4bfd0] leading-snug">
                    {avatar.authenticityNote}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 9. Account Settings & Progress Reset */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 space-y-5 vh-shadow">
          <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
            <User className="w-5 h-5 text-[#82632c] dark:text-[#d6ad62]" />
            <span>Особисті налаштування</span>
          </h2>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="profile-name"
                className="block text-sm font-semibold text-[#243044] dark:text-[#e5dec9] mb-1.5"
              >
                Ваше ім’я
              </label>
              <input
                id="profile-name"
                type="text"
                value={profile.name}
                onChange={(e) => onSetName(e.target.value)}
                maxLength={60}
                placeholder="Введіть ім’я"
                className="w-full h-11 px-3.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/50 dark:bg-[#0c1422] text-sm text-[#243044] dark:text-[#efe7d8] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between text-sm mb-1.5">
                <label
                  htmlFor="goal-score"
                  className="font-semibold text-[#243044] dark:text-[#e5dec9]"
                >
                  Цільовий бал НМТ
                </label>
                <span className="font-mono-num font-bold text-[#82632c] dark:text-[#d6ad62]">
                  {profile.goalScore} / 200
                </span>
              </div>
              <input
                id="goal-score"
                type="range"
                min={140}
                max={200}
                step={1}
                value={profile.goalScore}
                onChange={(e) => onSetGoalScore(Number(e.target.value))}
                className="w-full accent-[#b68a42]"
              />
              <div className="flex justify-between text-xs text-[#718096] tabular-nums mt-1">
                <span>140</span>
                <span>170</span>
                <span>200</span>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 flex flex-col justify-between gap-5 vh-shadow">
          <div className="space-y-2">
            <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8]">
              Дані та скидання прогресу
            </h2>
            <p className="text-sm text-[#718096] dark:text-[#b4bfd0] leading-relaxed">
              {cloudUser
                ? 'Ваш прогрес прив’язаний до акаунта VerHist та зберігається в базі Supabase. За потреби можна очистити пройдені тести й теми.'
                : 'Локальний прогрес зберігається на пристрої. Увійдіть за логіном, щоб перенести й захистити свої результати.'}
            </p>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="w-fit inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#b85c52]/60 text-[#b85c52] dark:text-[#f29d93] text-sm font-semibold hover:bg-[#b85c52]/10 transition-colors min-h-[44px]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Скинути прогрес підготовки</span>
            </button>
          ) : (
            <div className="rounded-xl border border-[#b85c52]/60 bg-[#f8e6e4] dark:bg-[#3a1f1d] p-4 space-y-3">
              <p className="text-sm font-semibold text-[#6d2922] dark:text-[#f8bcbc]">
                Точно очистити історію тестів, вивчені теми, карту та календар активності?
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#b85c52] text-white text-xs font-bold hover:brightness-110 transition-all min-h-[40px]"
                >
                  Так, скинути прогрес
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-4 py-2 rounded-lg border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-[#243044] dark:text-[#efe7d8] text-xs font-semibold min-h-[40px]"
                >
                  Скасувати
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
