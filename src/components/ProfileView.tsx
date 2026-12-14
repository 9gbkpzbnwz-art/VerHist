import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Cloud,
  LogOut,
  Moon,
  RotateCcw,
  Sun,
  Target,
  Trophy,
  User,
} from 'lucide-react';
import { PROFILE_AVATARS } from '../data/avatars';
import { ALL_LESSONS } from '../data/lessons';
import { MNEMONICS } from '../data/mnemonics';
import { AvatarPortrait } from './AvatarPortrait';
import { PWAInstallButton } from './PWAInstallButton';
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
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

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

    const totalQuestions = profile.attempts.reduce((acc, a) => acc + a.total, 0);
    const totalCorrect = profile.attempts.reduce((acc, a) => acc + a.score, 0);
    const avgAccuracy =
      totalQuestions > 0 ? Math.round((totalCorrect / totalQuestions) * 100) : 0;

    const nmtScores = profile.attempts
      .filter((a) => a.mode === 'nmt' && typeof a.nmtScaleScore === 'number')
      .map((a) => a.nmtScaleScore as number);
    const bestNmtScore = nmtScores.length > 0 ? Math.max(...nmtScores) : null;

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
        id: 'games-player',
        title: 'Майстер історичних ігор',
        description: 'Зіграти щонайменше 3 партії в ігровому розділі',
        unlocked: (profile.gameStats?.gamesPlayed ?? 0) >= 3,
      },
    ];

    return {
      topicTotal: topicLessons.length,
      completedTopicsCount,
      completedOverviewsCount,
      totalCompleted,
      completionPct,
      totalTests: profile.attempts.length,
      totalCorrect,
      totalQuestions,
      avgAccuracy,
      bestNmtScore,
      achievements,
    };
  }, [profile]);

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

  return (
    <div className="space-y-8">
      {/* Header personal cabinet card */}
      <section className="rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 vh-shadow">
        <div className="flex items-center gap-4 min-w-0">
          <AvatarPortrait avatar={currentAvatar} sizeClass="w-16 h-16 sm:w-20 sm:h-20" />
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-semibold text-[#718096] dark:text-[#b4bfd0] truncate">
              {cloudUser
                ? `Особистий кабінет · @${cloudUser.username}`
                : `Гостьовий профіль · Наставник ${currentAvatar.name}`}
            </p>
            <h1 className="font-display text-2xl sm:text-[28px] font-bold text-[#101b2d] dark:text-[#fffdf8] truncate">
              {displayUserName}
            </h1>
            <p className="text-sm text-[#82632c] dark:text-[#d6ad62] italic">
              «{currentAvatar.motto}»
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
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
                : 'Увійти або зареєструватись'}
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
              <span>{signingOut ? 'Вихід...' : 'Вийти з акаунта'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f1eadc] dark:bg-[#192840] text-sm font-semibold text-[#101b2d] dark:text-[#efe7d8] hover:brightness-95 transition-all min-h-[44px] whitespace-nowrap shrink-0"
          >
            {profile.theme === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-[#d6ad62]" />
                <span>Аристократична світла</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-[#101b2d]" />
                <span>Вечірня темна</span>
              </>
            )}
          </button>
          <PWAInstallButton />
        </div>
      </section>

      {/* Personal Progress & Testing Statistics */}
      <section className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 space-y-5 vh-shadow">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#82632c] dark:text-[#d6ad62]">
              Навчальний звіт
            </p>
            <h2 className="font-display text-xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
              Особистий прогрес і статистика тестування
            </h2>
          </div>
          <span className="text-xs font-semibold text-[#718096] dark:text-[#b4bfd0] tabular-nums">
            Засвоєно дат: {profile.masteredMnemonics.length}/{MNEMONICS.length}
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="font-semibold text-[#243044] dark:text-[#e5dec9]">
              Загальний прогрес програми НМТ ({stats.totalCompleted} із {ALL_LESSONS.length} уроків)
            </span>
            <span className="font-mono-num font-bold text-[#82632c] dark:text-[#d6ad62] tabular-nums">
              {stats.completionPct}%
            </span>
          </div>
          <div className="h-[10px] rounded-full bg-[#eee8dc] dark:bg-[#1c2c44] overflow-hidden">
            <div
              className="h-full vh-gold-bar transition-all duration-300"
              style={{ width: `${Math.max(4, stats.completionPct)}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-[16px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-[#718096] dark:text-[#b4bfd0]">
              <span>Опрацьовано тем</span>
              <BookOpen className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
            </div>
            <p className="font-display text-2xl font-bold text-[#101b2d] dark:text-[#fffdf8] tabular-nums">
              {stats.completedTopicsCount}/{stats.topicTotal}
            </p>
            <p className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
              Оглядів: {stats.completedOverviewsCount}/6
            </p>
          </div>

          <div className="rounded-[16px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-[#718096] dark:text-[#b4bfd0]">
              <span>Пройдено тестів</span>
              <CheckCircle2 className="w-4 h-4 text-[#477b62] dark:text-[#78d2a4]" />
            </div>
            <p className="font-display text-2xl font-bold text-[#101b2d] dark:text-[#fffdf8] tabular-nums">
              {stats.totalTests}
            </p>
            <p className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
              Правильних: {stats.totalCorrect}/{stats.totalQuestions}
            </p>
          </div>

          <div className="rounded-[16px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-[#718096] dark:text-[#b4bfd0]">
              <span>Середня точність</span>
              <Target className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
            </div>
            <p className="font-display text-2xl font-bold text-[#101b2d] dark:text-[#fffdf8] tabular-nums">
              {stats.totalTests > 0 ? `${stats.avgAccuracy}%` : '—'}
            </p>
            <p className="text-xs text-[#718096] dark:text-[#b4bfd0]">
              По всіх спробах
            </p>
          </div>

          <div className="rounded-[16px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] p-4 space-y-1">
            <div className="flex items-center justify-between text-xs text-[#718096] dark:text-[#b4bfd0]">
              <span>Найкращий НМТ</span>
              <Award className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
            </div>
            <p className="font-display text-2xl font-bold text-[#82632c] dark:text-[#d6ad62] tabular-nums">
              {stats.bestNmtScore !== null ? `${stats.bestNmtScore}` : '—'}
            </p>
            <p className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
              Ціль: {profile.goalScore} балів
            </p>
          </div>
        </div>
      </section>

      {/* Personal Achievements */}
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

      {/* Avatar Picker (strictly 6 verified historical figures) */}
      <section className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 space-y-4 vh-shadow">
        <div className="space-y-1">
          <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8]">
            Історичний аватар профілю
          </h2>
          <p className="text-sm text-[#718096] dark:text-[#b4bfd0]">
            Оберіть постать, яка надихатиме вас на шляху до найвищого балу на НМТ.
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
                className={`text-left rounded-[16px] border p-4 flex items-center gap-4 transition-all min-h-[88px] ${
                  isSelected
                    ? 'border-[#d6ad62] border-2 bg-[#fbf5e8] dark:bg-[#1b2b44]'
                    : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0e1726] hover:border-[#d6ad62]'
                }`}
              >
                <AvatarPortrait avatar={avatar} sizeClass="w-14 h-14" />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-display text-sm font-bold text-[#101b2d] dark:text-[#fffdf8] truncate">
                      {avatar.name}
                    </p>
                    {isSelected && (
                      <Check className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-[#718096] dark:text-[#b4bfd0] truncate">
                    {avatar.era}
                  </p>
                  <p className="text-xs text-[#243044] dark:text-[#e5dec9] line-clamp-1">
                    {avatar.motto}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Account Settings & Reset */}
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
                Точно очистити історію тестів, вивчені теми та асоціації?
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
