import React from 'react';
import { Cloud, MessageSquare, Moon, Sun } from 'lucide-react';
import { AvatarPortrait } from './AvatarPortrait';
import type { ProfileAvatar } from '../types';

export type AppTab =
  | 'curriculum'
  | 'simulator'
  | 'mnemonics'
  | 'game'
  | 'support'
  | 'career'
  | 'analytics'
  | 'profile';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenAiChat: () => void;
  onOpenAuth: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  isSignedIn: boolean;
  currentAvatar: ProfileAvatar;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'simulator', label: 'Тести' },
  { id: 'mnemonics', label: 'Асоціації' },
  { id: 'game', label: 'Ігри' },
  { id: 'support', label: 'Підтримка' },
  { id: 'career', label: 'Професії' },
  { id: 'analytics', label: 'Прогрес' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onOpenAiChat,
  onOpenAuth,
  theme,
  onToggleTheme,
  isSignedIn,
  currentAvatar,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#101b2d] text-white border-b border-[#d6ad62]/20 shadow-[0_5px_20px_rgba(0,0,0,0.16)] pt-safe">
      {/* Desktop 3-zone Top Bar Contract */}
      <div className="hidden md:flex max-w-[1180px] mx-auto h-[72px] px-4 lg:px-6 items-center justify-between gap-2.5">
        <button
          type="button"
          onClick={() => onSelectTab('curriculum')}
          className="flex items-center gap-2.5 lg:gap-3 text-left whitespace-nowrap shrink-0 group"
        >
          <span className="font-display text-[24px] lg:text-[26px] font-bold tracking-wide text-white leading-none">
            Ver<span className="text-[#d6ad62]">Hist</span>
          </span>
          <small className="text-[10px] lg:text-[11px] font-bold tracking-[0.15em] uppercase border-l border-white/20 pl-2.5 inline-flex items-center gap-1">
            <span className="text-white">історія</span>
            <span className="text-[#d6ad62]">щодня</span>
          </small>
        </button>

        <nav className="flex items-center gap-0.5 lg:gap-1 text-xs xl:text-sm font-medium min-w-0" aria-label="Головна навігація">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`px-2 lg:px-2.5 xl:px-3 py-2 rounded-[10px] whitespace-nowrap shrink-0 transition-colors min-h-[40px] ${
                  isActive
                    ? 'bg-white/12 text-[#d6ad62] font-semibold'
                    : 'text-[#dce2eb] hover:bg-white/10 hover:text-[#d6ad62]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'}
            title={theme === 'dark' ? 'Перемкнути на світлу тему' : 'Перемкнути на темну тему'}
            className="w-10 h-10 rounded-[10px] border border-white/20 bg-white/10 text-white hover:border-[#d6ad62] hover:text-[#d6ad62] transition-colors flex items-center justify-center shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#d6ad62]" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-1.5 justify-center px-2.5 lg:px-3 py-2 rounded-[10px] border border-white/25 bg-white/10 text-white text-xs xl:text-sm font-medium hover:border-[#d6ad62] hover:text-[#d6ad62] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            {isSignedIn && <Cloud className="w-3.5 h-3.5 text-[#d6ad62] shrink-0" />}
            <span>{isSignedIn ? 'Акаунт' : 'Увійти'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenAiChat}
            className="inline-flex items-center gap-1.5 px-2.5 lg:px-3.5 py-2 rounded-xl bg-[#d6ad62] text-[#1b2638] text-xs xl:text-sm font-bold hover:brightness-105 transition-all whitespace-nowrap shrink-0 min-h-[40px] shadow-[0_4px_12px_rgba(0,0,0,0.18)]"
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span className="hidden lg:inline">Gemini бот</span>
            <span className="lg:hidden">Gemini</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            aria-label="Відкрити профіль"
            title="Профіль та аватар"
            className={`p-0.5 rounded-xl transition-all shrink-0 ${
              activeTab === 'profile'
                ? 'ring-2 ring-[#d6ad62]'
                : 'hover:ring-2 hover:ring-white/30'
            }`}
          >
            <AvatarPortrait avatar={currentAvatar} sizeClass="w-9 h-9 rounded-lg" />
          </button>
        </div>
      </div>

      {/* Mobile Compact Header */}
      <div className="flex md:hidden h-14 px-3 items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onSelectTab('curriculum')}
          className="flex flex-col items-start justify-center text-left whitespace-nowrap shrink-0 min-h-[44px]"
        >
          <span className="font-display text-[19px] font-bold tracking-wide text-white leading-none">
            Ver<span className="text-[#d6ad62]">Hist</span>
          </span>
          <small className="text-[9px] font-bold tracking-[0.12em] uppercase leading-none mt-1 inline-flex items-center gap-1">
            <span className="text-white">історія</span>
            <span className="text-[#d6ad62]">щодня</span>
          </small>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Увімкнути світлу тему' : 'Увімкнути темну тему'}
            className="w-9 h-9 rounded-lg border border-white/20 bg-white/10 text-white hover:border-[#d6ad62] flex items-center justify-center shrink-0"
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-[#d6ad62]" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAiChat}
            aria-label="Відкрити Gemini бота"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-[#d6ad62] text-[#101b2d] text-xs font-bold whitespace-nowrap min-h-[36px]"
          >
            <MessageSquare className="w-3.5 h-3.5 shrink-0" />
            <span>Gemini</span>
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-white/25 bg-white/10 text-white text-xs font-semibold hover:border-[#d6ad62] hover:text-[#d6ad62] whitespace-nowrap min-h-[36px]"
          >
            {isSignedIn && <Cloud className="w-3 h-3 text-[#d6ad62] shrink-0" />}
            <span>{isSignedIn ? 'Акаунт' : 'Увійти'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('profile')}
            aria-label="Відкрити профіль"
            className="min-h-[44px] min-w-[32px] flex items-center justify-end shrink-0"
          >
            <AvatarPortrait avatar={currentAvatar} sizeClass="w-8 h-8 rounded-lg" />
          </button>
        </div>
      </div>
    </header>
  );
};
