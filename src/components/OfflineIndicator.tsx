import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="bg-[#f4ecd9] dark:bg-[#1b2c45] border-b border-[#d6ad62]/50 text-[#101b2d] dark:text-[#e4c783] px-4 py-2 text-xs font-medium"
    >
      <div className="max-w-[1180px] mx-auto flex items-center justify-center gap-2 text-center">
        <WifiOff className="w-3.5 h-3.5 shrink-0 text-[#82632c] dark:text-[#d6ad62]" />
        <span>
          Офлайн-режим: усі 32 теми, 6 оглядів, тести та асоціації працюють без інтернету. Для вікна «Запитати ШІ» потрібне з’єднання.
        </span>
      </div>
    </div>
  );
};
