import React from 'react';
import { BarChart3, BookOpen, BrainCircuit, CheckSquare, MessageSquare } from 'lucide-react';
import type { AppTab } from './TopBar';

interface MobileBottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenAiChat: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  onOpenAiChat,
}) => {
  const items: Array<{
    id: AppTab | 'ai';
    label: string;
    icon: React.FC<{ className?: string }>;
  }> = [
    { id: 'curriculum', label: 'Головна', icon: BookOpen },
    { id: 'simulator', label: 'Тести', icon: CheckSquare },
    { id: 'mnemonics', label: 'Асоціації', icon: BrainCircuit },
    { id: 'analytics', label: 'Прогрес', icon: BarChart3 },
    { id: 'ai', label: 'ШІ-гід', icon: MessageSquare },
  ];

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#101b2d]/95 backdrop-blur-md border-t border-[#d6ad62]/25 pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.2)]"
      aria-label="Мобільна навігація"
    >
      <div className="grid grid-cols-5 h-16 items-center">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.id !== 'ai' && activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'ai') {
                  onOpenAiChat();
                } else {
                  onSelectTab(item.id);
                }
              }}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-1 transition-colors ${
                isActive
                  ? 'text-[#d6ad62] font-bold'
                  : 'text-[#dce2eb]/85 hover:text-[#d6ad62]'
              }`}
            >
              <Icon className="w-5 h-5 shrink-0" />
              <span className="text-[11px] leading-tight whitespace-nowrap truncate max-w-full">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
