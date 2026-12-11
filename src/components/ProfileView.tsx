import React, { useState } from 'react';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { Check, Cloud, Moon, RotateCcw, Sun, User } from 'lucide-react';
import { PROFILE_AVATARS } from '../data/avatars';
import { AvatarPortrait } from './AvatarPortrait';
import { PWAInstallButton } from './PWAInstallButton';
import type { CloudSyncStatus } from '../hooks/useUserProfile';
import type { ProfileAvatar, UserProfileState } from '../types';

interface ProfileViewProps {
  profile: UserProfileState;
  currentAvatar: ProfileAvatar;
  cloudUser: SupabaseUser | null;
  syncStatus: CloudSyncStatus;
  onOpenAuth: () => void;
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
  onSetName,
  onSetAvatarId,
  onSetGoalScore,
  onToggleTheme,
  onResetProgress,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-8">
      {/* Header profile preview */}
      <section className="rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 vh-shadow">
        <div className="flex items-center gap-4">
          <AvatarPortrait avatar={currentAvatar} sizeClass="w-16 h-16 sm:w-20 sm:h-20" />
          <div className="space-y-1 min-w-0">
            <p className="text-xs font-semibold text-[#718096] dark:text-[#b4bfd0]">
              Ваш обраний наставник · {currentAvatar.name}
            </p>
            <h1 className="font-display text-2xl font-bold text-[#101b2d] dark:text-[#fffdf8] truncate">
              {profile.name.trim() || 'Абітурієнт'}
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
                  : `Акаунт (${cloudUser.email})`
                : 'Увійти або зареєструватись'}
            </span>
          </button>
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
                maxLength={40}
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
              Весь ваш прогрес зберігається локально на пристрої та працює навіть без інтернету. За потреби ви можете очистити пройдені тести та статистику, зберігши своє ім’я, тему й обраний аватар.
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
