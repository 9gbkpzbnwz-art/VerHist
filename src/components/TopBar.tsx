import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  BrainCircuit,
  CheckSquare,
  ChevronRight,
  Cloud,
  Compass,
  Gamepad2,
  HeartHandshake,
  Menu,
  MessageSquare,
  Moon,
  Sun,
  User,
  X,
} from 'lucide-react';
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

const DESKTOP_NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'simulator', label: 'Тести' },
  { id: 'mnemonics', label: 'Асоціації' },
  { id: 'game', label: 'Ігри' },
  { id: 'support', label: 'Підтримка' },
  { id: 'career', label: 'Професії' },
  { id: 'analytics', label: 'Прогрес' },
];

const DRAWER_SECTIONS: Array<{
  id: AppTab;
  label: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'curriculum',
    label: 'Навчання і програма',
    subtitle: '32 теми, 6 оглядів та аудіолекції',
    icon: BookOpen,
  },
  {
    id: 'simulator',
    label: 'Тести й Пробний НМТ',
    subtitle: 'Діагностика та шкала 100–200 балів',
    icon: CheckSquare,
  },
  {
    id: 'mnemonics',
    label: 'Асоціації дат',
    subtitle: 'Мнемоніка для легкого запам’ятовування',
    icon: BrainCircuit,
  },
  {
    id: 'game',
    label: 'Історичні ігри',
    subtitle: 'Хроно-Стрічка, пари та бліц 60с',
    icon: Gamepad2,
  },
  {
    id: 'support',
    label: 'Психологічна підтримка',
    subtitle: 'Цитати, дихання 4-4-6 та баланс',
    icon: HeartHandshake,
  },
  {
    id: 'career',
    label: 'Професії та вибір вишу',
    subtitle: 'Профорієнтація й підбір за тестами',
    icon: Compass,
  },
  {
    id: 'analytics',
    label: 'Прогрес та аналітика',
    subtitle: 'Сильні й слабкі епохи за балами',
    icon: BarChart3,
  },
  {
    id: 'profile',
    label: 'Профіль й аватар',
    subtitle: 'Цільовий бал НМТ, наставник і тема',
    icon: User,
  },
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
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [menuOpen]);

  const handleChooseSection = (tab: AppTab) => {
    setMenuOpen(false);
    onSelectTab(tab);
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-[#101b2d] text-white border-b border-[#d6ad62]/20 shadow-[0_5px_20px_rgba(0,0,0,0.16)] pt-safe">
        {/* Desktop Top Bar */}
        <div className="hidden lg:flex max-w-[1180px] mx-auto h-[72px] px-6 items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectTab('curriculum')}
            className="flex items-center gap-3 text-left whitespace-nowrap shrink-0 group"
          >
            <span className="font-display text-[26px] font-bold tracking-wide text-white leading-none">
              Ver<span className="text-[#d6ad62]">Hist</span>
            </span>
            <small className="text-[11px] font-bold tracking-[0.15em] uppercase border-l border-white/20 pl-2.5 inline-flex items-center gap-1">
              <span className="text-white">історія</span>
              <span className="text-[#d6ad62]">щодня</span>
            </small>
          </button>

          <nav className="flex items-center gap-1 text-sm font-medium min-w-0" aria-label="Головна навігація">
            {DESKTOP_NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`px-3 py-2 rounded-[10px] whitespace-nowrap shrink-0 transition-colors min-h-[40px] ${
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
              className="inline-flex items-center gap-1.5 justify-center px-3 py-2 rounded-[10px] border border-white/25 bg-white/10 text-white text-sm font-medium hover:border-[#d6ad62] hover:text-[#d6ad62] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              {isSignedIn && <Cloud className="w-3.5 h-3.5 text-[#d6ad62] shrink-0" />}
              <span>{isSignedIn ? 'Акаунт' : 'Увійти'}</span>
            </button>

            <button
              type="button"
              onClick={onOpenAiChat}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#d6ad62] text-[#1b2638] text-sm font-bold hover:brightness-105 transition-all whitespace-nowrap shrink-0 min-h-[40px] shadow-[0_4px_12px_rgba(0,0,0,0.18)]"
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span>Gemini бот</span>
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

        {/* Mobile & Tablet Header with 3-line Menu Button */}
        <div className="flex lg:hidden h-14 px-2.5 sm:px-4 items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label={menuOpen ? 'Закрити меню розділів' : 'Відкрити меню розділів'}
              aria-expanded={menuOpen}
              className="w-10 h-10 min-w-[40px] min-h-[40px] rounded-xl border border-white/20 bg-white/10 text-white hover:border-[#d6ad62] hover:text-[#d6ad62] transition-colors flex items-center justify-center shrink-0"
            >
              {menuOpen ? <X className="w-5 h-5 text-[#d6ad62]" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => handleChooseSection('curriculum')}
              className="flex flex-col items-start justify-center text-left whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <span className="font-display text-[18px] sm:text-[20px] font-bold tracking-wide text-white leading-none">
                Ver<span className="text-[#d6ad62]">Hist</span>
              </span>
              <small className="text-[8.5px] sm:text-[9px] font-bold tracking-[0.1em] uppercase leading-none mt-1 inline-flex items-center gap-1">
                <span className="text-white">історія</span>
                <span className="text-[#d6ad62]">щодня</span>
              </small>
            </button>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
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
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg bg-[#d6ad62] text-[#101b2d] text-[11px] sm:text-xs font-bold whitespace-nowrap min-h-[36px]"
            >
              <MessageSquare className="w-3.5 h-3.5 shrink-0" />
              <span>Gemini</span>
            </button>

            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-lg border border-white/25 bg-white/10 text-white text-[11px] sm:text-xs font-semibold hover:border-[#d6ad62] hover:text-[#d6ad62] whitespace-nowrap min-h-[36px]"
            >
              {isSignedIn && <Cloud className="w-3 h-3 text-[#d6ad62] shrink-0" />}
              <span>{isSignedIn ? 'Акаунт' : 'Увійти'}</span>
            </button>

            <button
              type="button"
              onClick={() => handleChooseSection('profile')}
              aria-label="Відкрити профіль"
              className="min-h-[44px] min-w-[32px] flex items-center justify-end shrink-0"
            >
              <AvatarPortrait avatar={currentAvatar} sizeClass="w-8 h-8 rounded-lg" />
            </button>
          </div>
        </div>
      </header>

      {/* Slide-out Navigation Drawer (All Sections) */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Усі розділи платформи"
        >
          <div
            className="fixed inset-0 bg-[#080f1b]/65 backdrop-blur-sm"
            onClick={() => setMenuOpen(false)}
          />

          <aside className="relative z-10 w-[86vw] max-w-[340px] h-full bg-[#fffdf8] dark:bg-[#101b2d] text-[#243044] dark:text-[#efe7d8] border-r border-[#e9e1d3] dark:border-[#d6ad62]/25 shadow-2xl flex flex-col">
            <div className="px-4 py-4 bg-[#101b2d] text-white border-b border-[#d6ad62]/20 flex items-center justify-between gap-3 pt-safe">
              <div className="flex flex-col">
                <span className="font-display text-xl font-bold leading-none">
                  Ver<span className="text-[#d6ad62]">Hist</span>
                </span>
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] mt-1">
                  <span className="text-white">історія</span>{' '}
                  <span className="text-[#d6ad62]">щодня</span>
                </span>
              </div>

              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Закрити меню"
                className="w-11 h-11 rounded-xl border border-white/20 bg-white/10 text-white hover:border-[#d6ad62] flex items-center justify-center shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto p-3 space-y-1.5" aria-label="Розділи сайту">
              {DRAWER_SECTIONS.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleChooseSection(item.id)}
                    className={`w-full text-left px-3.5 py-3 rounded-2xl border transition-all flex items-center gap-3 min-h-[56px] ${
                      isActive
                        ? 'border-[#d6ad62] bg-[#fbf5e8] dark:bg-[#1a2942] text-[#101b2d] dark:text-[#fffdf8]'
                        : 'border-transparent hover:border-[#e9e1d3] dark:hover:border-[#2a3b58] hover:bg-[#f7f1e5]/70 dark:hover:bg-[#162339]'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        isActive
                          ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                          : 'bg-[#f1eadc] dark:bg-[#192840] text-[#82632c] dark:text-[#d6ad62]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold leading-tight truncate">{item.label}</p>
                      <p className="text-xs text-[#718096] dark:text-[#b4bfd0] truncate mt-0.5">
                        {item.subtitle}
                      </p>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#82632c] dark:text-[#d6ad62]' : 'text-[#9aa5b5]'
                      }`}
                    />
                  </button>
                );
              })}
            </nav>

            <div className="p-3 border-t border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/60 dark:bg-[#0c1422] space-y-2 pb-safe">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenAiChat();
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#d6ad62] text-[#101b2d] text-sm font-bold hover:brightness-105 min-h-[44px]"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Запитати Gemini бота</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenAuth();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#131f33] text-xs font-semibold text-[#101b2d] dark:text-[#efe7d8] min-h-[44px]"
                >
                  <Cloud className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
                  <span>{isSignedIn ? 'Акаунт' : 'Увійти'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#131f33] text-xs font-semibold text-[#101b2d] dark:text-[#efe7d8] min-h-[44px]"
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="w-4 h-4 text-[#d6ad62]" />
                      <span>Світла</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-4 h-4 text-[#101b2d]" />
                      <span>Темна</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
