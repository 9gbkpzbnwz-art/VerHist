import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Search,
  Sparkles,
} from 'lucide-react';
import { ERAS } from '../data/eras';
import { MNEMONICS } from '../data/mnemonics';
import type { AiChatContext } from '../types';

interface MnemonicsViewProps {
  masteredIds: string[];
  onToggleMastered: (id: string) => void;
  onAskAi: (prompt: string, context?: AiChatContext) => void;
}

export const MnemonicsView: React.FC<MnemonicsViewProps> = ({
  masteredIds,
  onToggleMastered,
  onAskAi,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [eraFilter, setEraFilter] = useState<number | 'all'>('all');
  const [trainingMode, setTrainingMode] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const filteredMnemonics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MNEMONICS.filter((item) => {
      if (eraFilter !== 'all' && item.eraId !== eraFilter) return false;
      if (!q) return true;
      return (
        item.date.toLowerCase().includes(q) ||
        item.event.toLowerCase().includes(q) ||
        item.hookTitle.toLowerCase().includes(q) ||
        item.mnemonic.toLowerCase().includes(q) ||
        item.visualCue.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, eraFilter]);

  const toggleTrainingMode = () => {
    setTrainingMode((prev) => {
      const next = !prev;
      if (next) {
        setRevealedIds({});
      }
      return next;
    });
  };

  const toggleRevealCard = (id: string) => {
    if (!trainingMode) return;
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-8">
      {/* Header & Training Controls */}
      <section className="rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 sm:p-8 space-y-5 vh-shadow">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#82632c] dark:text-[#d6ad62]">
              Мнемонічні образи · Засвоєно {masteredIds.length} з {MNEMONICS.length}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
              Асоціації для запам’ятовування дат
            </h1>
            <p className="text-sm sm:text-base text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
              Замість механічного зубріння використовуйте візуальні гачки, рими та гру цифр. Увімкніть режим тренування пам’яті, щоб приховати роки й перевірити себе по кліку.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={toggleTrainingMode}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-bold transition-all min-h-[44px] whitespace-nowrap shrink-0 ${
                trainingMode
                  ? 'border-[#101b2d] bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                  : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f1eadc] dark:bg-[#192840] text-[#101b2d] dark:text-[#efe7d8] hover:brightness-95'
              }`}
            >
              {trainingMode ? (
                <>
                  <Eye className="w-4 h-4" />
                  <span>Режим тренування увімкнено</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-4 h-4" />
                  <span>Сховати дати (тренування пам’яті)</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Search & Era Filter */}
        <div className="pt-2 space-y-3">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Пошук дати, події або асоціації..."
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/50 dark:bg-[#0c1422] text-sm text-[#243044] dark:text-[#efe7d8] placeholder:text-[#718096] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setEraFilter('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                eraFilter === 'all'
                  ? 'border-[#b68a42] bg-[#f3ead7] dark:bg-[#1e2f4a] text-[#101b2d] dark:text-[#d6ad62]'
                  : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-[#526075] dark:text-[#b4bfd0] hover:border-[#d6ad62]'
              }`}
            >
              Усі періоди
            </button>
            {ERAS.map((era) => (
              <button
                key={era.id}
                type="button"
                onClick={() => setEraFilter(era.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                  eraFilter === era.id
                    ? 'border-[#b68a42] bg-[#f3ead7] dark:bg-[#1e2f4a] text-[#101b2d] dark:text-[#d6ad62]'
                    : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-[#526075] dark:text-[#b4bfd0] hover:border-[#d6ad62]'
                }`}
              >
                {era.shortTitle}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Cards Grid */}
      {filteredMnemonics.length === 0 ? (
        <div className="rounded-[18px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-10 text-center text-sm text-[#718096] dark:text-[#b4bfd0] vh-shadow">
          Асоціацій за вашим запитом не знайдено.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredMnemonics.map((item) => {
            const isMastered = masteredIds.includes(item.id);
            const isDateVisible = !trainingMode || Boolean(revealedIds[item.id]);
            const era = ERAS.find((e) => e.id === item.eraId);

            return (
              <article
                key={item.id}
                onClick={() => toggleRevealCard(item.id)}
                className={`rounded-[20px] border p-5 sm:p-6 flex flex-col justify-between gap-4 transition-all vh-shadow ${
                  trainingMode ? 'cursor-pointer' : ''
                } ${
                  isMastered
                    ? 'border-[#477b62]/60 bg-[#f1f6f1] dark:bg-[#132920]'
                    : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <span className="text-xs font-medium text-[#718096] dark:text-[#b4bfd0]">
                        {era?.shortTitle}
                      </span>
                      <div>
                        {isDateVisible ? (
                          <p className="text-xl font-mono-num font-bold text-[#82632c] dark:text-[#d6ad62]">
                            {item.date}
                          </p>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#82632c] dark:text-[#e4c783]">
                            <Eye className="w-4 h-4" />
                            <span>Натисніть, щоб відкрити дату</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleMastered(item.id);
                      }}
                      className={`min-h-[38px] px-3 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                        isMastered
                          ? 'border-[#477b62]/60 bg-[#e8f0e9] dark:bg-[#173326] text-[#2e5a44] dark:text-[#86d8af]'
                          : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/60 dark:bg-[#0e1726] text-[#243044] dark:text-[#dce2eb] hover:border-[#d6ad62]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{isMastered ? 'Засвоєно' : 'Позначити'}</span>
                    </button>
                  </div>

                  <h3 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] leading-snug">
                    {item.event}
                  </h3>

                  <div className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f4ecd9]/65 dark:bg-[#0e1726] p-4 space-y-2">
                    <p className="text-xs font-bold text-[#82632c] dark:text-[#d6ad62]">
                      {item.hookTitle}
                    </p>
                    <p className="text-sm text-[#243044] dark:text-[#e5dec9] leading-relaxed">
                      {item.mnemonic}
                    </p>
                    <p className="text-xs text-[#718096] dark:text-[#b4bfd0] pt-1">
                      Образ: {item.visualCue}
                    </p>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#e9e1d3] dark:border-[#2a3b58] flex flex-wrap items-center justify-between gap-3">
                  <span className="text-xs text-[#718096] dark:text-[#b4bfd0]">
                    {trainingMode && !isDateVisible
                      ? 'Пригадайте рік за подією та підказкою'
                      : 'Потрібен інший образ?'}
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAskAi(
                        `Придумай ще одну нову, яскраву асоціацію або риму до дати ${item.date} (${item.event}), щоб вона легко запам’яталася для НМТ.`,
                        { date: item.date, event: item.event, mode: 'mnemonic' },
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fbf5e8] dark:bg-[#1a2942] text-xs font-bold text-[#82632c] dark:text-[#d6ad62] hover:border-[#d6ad62] transition-colors whitespace-nowrap shrink-0 min-h-[38px]"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Ще асоціація від ШІ</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
