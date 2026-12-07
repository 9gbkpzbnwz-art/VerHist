import React from 'react';
import { MessageSquare } from 'lucide-react';
import { AvatarPortrait } from './AvatarPortrait';
import type { ProfileAvatar } from '../types';

export type AppTab = 'curriculum' | 'simulator' | 'mnemonics' | 'analytics' | 'profile';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenAiChat: () => void;
  currentAvatar: ProfileAvatar;
  pageLabel: string;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'curriculum', label: 'Головна' },
  { id: 'simulator', label: 'Діагностика' },
  { id: 'mnemonics', label: 'Асоціації' },
  { id: 'analytics', label: 'Прогрес' },
  { id: 'profile', label: 'Профіль' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  onOpenAiChat,
  currentAvatar,
  pageLabel,
}) => {
  return (
    <header className="sticky top-0 z-30 bg-[#101b2d] text-white border-b border-[#d6ad62]/20 shadow-[0_5px_20px_rgba(0,0,0,0.16)] pt-safe">
      {/* Desktop 3-zone Top Bar Contract */}
      <div className="hidden md:flex max-w-[1180px] mx-auto h-[72px] px-6 items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => onSelectTab('curriculum')}
          className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 group"
        >
          <span className="font-display text-[26px] font-bold tracking-wide text-white leading-none">
            Ver<span className="text-[#d6ad62]">Hist</span>
          </span>
          <small className="text-[10px] font-semibold tracking-[0.18em] uppercase text-[#c5cbd5] border-l border-white/15 pl-3">
            історія щодня
          </small>
        </button>

        <nav className="flex items-center gap-1.5 text-sm font-medium" aria-label="Головна навігація">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`px-3.5 py-2.5 rounded-[10px] whitespace-nowrap shrink-0 transition-colors min-h-[40px] ${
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

        <button
          type="button"
          onClick={onOpenAiChat}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#d6ad62] text-[#1b2638] text-sm font-bold hover:brightness-105 transition-all whitespace-nowrap shrink-0 min-h-[42px] shadow-[0_4px_12px_rgba(0,0,0,0.18)]"
        >
          <MessageSquare className="w-4 h-4 shrink-0" />
          <span>Запитати ШІ</span>
        </button>
      </div>

      {/* Mobile Compact Header */}
      <div className="flex md:hidden h-14 px-3.5 items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onSelectTab('curriculum')}
          className="font-display text-xl font-bold tracking-wide text-white whitespace-nowrap shrink-0 min-h-[44px] flex items-center"
        >
          Ver<span className="text-[#d6ad62]">Hist</span>
        </button>

        <span className="text-xs font-medium text-[#d8dfeb] truncate max-w-[155px] text-center">
          {pageLabel}
        </span>

        <button
          type="button"
          onClick={() => onSelectTab('profile')}
          aria-label="Відкрити профіль"
          className="min-h-[44px] min-w-[44px] flex items-center justify-end shrink-0"
        >
          <AvatarPortrait avatar={currentAvatar} sizeClass="w-8 h-8 rounded-lg" />
        </button>
      </div>
    </header>
  );
};
