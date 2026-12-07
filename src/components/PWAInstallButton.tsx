import React, { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'default' | 'compact';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'default' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#d6ad62] text-[#1b2638] font-bold hover:brightness-105 transition-all whitespace-nowrap shrink-0 min-h-[44px] shadow-[0_4px_12px_rgba(0,0,0,0.08)] ${
          variant === 'compact' ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-sm'
        }`}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Встановити застосунок</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f1eadc] dark:bg-[#192840] text-[#101b2d] dark:text-[#efe7d8] font-semibold hover:brightness-95 transition-all whitespace-nowrap shrink-0 min-h-[44px] ${
          variant === 'compact' ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-sm'
        }`}
      >
        <Smartphone className="w-4 h-4 shrink-0 text-[#82632c] dark:text-[#d6ad62]" />
        <span>{isIOS ? 'На екран iPhone' : 'Як встановити на телефон'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#08111d]/80 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-md rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="pwa-guide-title" className="font-display text-xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
                  Встановлення VerHist на телефон
                </h3>
                <p className="mt-1 text-sm text-[#718096] dark:text-[#b4bfd0]">
                  Працює офлайн на iPhone, Android та комп’ютері без App Store чи Google Play.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Закрити підказку"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#718096] hover:bg-[#f3ead7] dark:hover:bg-[#1e2f4a]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-3.5 text-sm text-[#243044] dark:text-[#e5dec9]">
              <div className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/70 dark:bg-[#0e1726] p-4">
                <p className="font-semibold text-[#101b2d] dark:text-[#d6ad62] flex items-center gap-2">
                  <Share className="w-4 h-4 text-[#b68a42] dark:text-[#d6ad62]" />
                  На iPhone / iPad (Safari)
                </p>
                <ol className="mt-2 list-decimal list-inside space-y-1 text-[#526075] dark:text-[#b4bfd0]">
                  <li>Натисніть кнопку «Поділитися» на панелі Safari.</li>
                  <li>Прокрутіть униз і виберіть «На початковий екран».</li>
                  <li>Підтвердьте назву «VerHist» і натисніть «Додати».</li>
                </ol>
              </div>

              <div className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/70 dark:bg-[#0e1726] p-4">
                <p className="font-semibold text-[#101b2d] dark:text-[#d6ad62] flex items-center gap-2">
                  <Download className="w-4 h-4 text-[#b68a42] dark:text-[#d6ad62]" />
                  На Android / ПК (Chrome, Edge)
                </p>
                <p className="mt-2 text-[#526075] dark:text-[#b4bfd0]">
                  Відкрийте меню браузера (три крапки) та оберіть «Встановити застосунок» або натисніть іконку встановлення в адресному рядку.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 w-full min-h-[44px] rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-sm font-bold hover:brightness-110 transition-all"
            >
              Зрозуміло
            </button>
          </div>
        </div>
      )}
    </>
  );
};
