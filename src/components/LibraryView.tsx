import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  History,
  Map as MapIcon,
  Maximize2,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Search,
  Timer,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { ERAS } from '../data/eras';
import { ALL_LESSONS } from '../data/lessons';
import { LIBRARY_CATEGORIES, LIBRARY_ENTRIES } from '../data/libraryData';
import type { AiChatContext, LibraryCategoryId, LibraryEntry } from '../types';

interface LibraryViewProps {
  favoriteIds: string[];
  onToggleFavorite: (entryId: string) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenAtlas: () => void;
  onAskAi: (prompt: string, context?: AiChatContext) => void;
}

function getEntryTopicNumbers(entry: LibraryEntry): number[] {
  if (entry.topicNumbers && entry.topicNumbers.length > 0) {
    return entry.topicNumbers;
  }
  if (entry.linkedLessonId?.startsWith('topic-')) {
    const parsed = Number(entry.linkedLessonId.replace('topic-', ''));
    if (Number.isFinite(parsed) && parsed > 0) {
      return [parsed];
    }
  }
  return [];
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  favoriteIds,
  onToggleFavorite,
  onOpenLesson,
  onOpenAtlas,
  onAskAi,
}) => {
  const [activeCategory, setActiveCategory] = useState<LibraryCategoryId | 'all' | 'favorites'>('all');
  const [eraFilter, setEraFilter] = useState<number | 'all'>('all');
  const [topicFilter, setTopicFilter] = useState<number | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState<number>(24);
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(null);
  const [answerMap, setAnswerMap] = useState<Record<string, number>>({});

  // 60-second memory mode
  const [quickModeOpen, setQuickModeOpen] = useState(false);
  const [quickIndex, setQuickIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [timerRunning, setTimerRunning] = useState(false);

  // Fullscreen image lightbox for detailed monument/map study
  const [lightboxVisual, setLightboxVisual] = useState<{
    imageUrl: string;
    title: string;
    caption: string;
    authenticityLabel?: string;
    authenticityNote?: string;
    isMap?: boolean;
  } | null>(null);

  useEffect(() => {
    if (!quickModeOpen || !timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [quickModeOpen, timerRunning]);

  const topicOptions = useMemo(
    () =>
      ALL_LESSONS.filter((l) => l.kind === 'topic').sort((a, b) => a.number - b.number),
    [],
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of LIBRARY_CATEGORIES) {
      counts[cat.id] = 0;
    }
    for (const entry of LIBRARY_ENTRIES) {
      counts[entry.category] = (counts[entry.category] ?? 0) + 1;
    }
    return counts;
  }, []);

  useEffect(() => {
    setVisibleLimit(24);
  }, [activeCategory, eraFilter, topicFilter, searchQuery]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return LIBRARY_ENTRIES.filter((entry) => {
      if (activeCategory === 'favorites' && !favoriteIds.includes(entry.id)) return false;
      if (activeCategory !== 'all' && activeCategory !== 'favorites' && entry.category !== activeCategory) {
        return false;
      }
      if (eraFilter !== 'all' && entry.eraId !== eraFilter) return false;
      const entryTopics = getEntryTopicNumbers(entry);
      if (topicFilter !== 'all' && !entryTopics.includes(topicFilter)) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.subtitle.toLowerCase().includes(q) ||
        entry.summary.toLowerCase().includes(q) ||
        entryTopics.some((n) => `тема ${n}`.includes(q)) ||
        entry.theory.some((p) => p.toLowerCase().includes(q)) ||
        entry.figures.some((f) => f.toLowerCase().includes(q)) ||
        entry.keyDates.some(
          (d) => d.date.toLowerCase().includes(q) || d.event.toLowerCase().includes(q),
        )
      );
    });
  }, [activeCategory, eraFilter, topicFilter, searchQuery, favoriteIds]);

  const visibleEntries = useMemo(
    () => filteredEntries.slice(0, visibleLimit),
    [filteredEntries, visibleLimit],
  );

  // Cross-index matches from the 32 NMT topics when user searches
  const curriculumMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (q.length < 2) return [];
    const results: Array<{
      lessonId: string;
      lessonTitle: string;
      matchType: 'Термін' | 'Дата' | 'Діяч' | 'Тема';
      label: string;
      detail: string;
    }> = [];

    for (const lesson of ALL_LESSONS) {
      if (eraFilter !== 'all' && lesson.eraId !== eraFilter) continue;
      for (const term of lesson.terms) {
        if (term.term.toLowerCase().includes(q) || term.definition.toLowerCase().includes(q)) {
          results.push({
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            matchType: 'Термін',
            label: term.term,
            detail: term.definition,
          });
        }
      }
      for (const date of lesson.dates) {
        if (date.date.toLowerCase().includes(q) || date.event.toLowerCase().includes(q)) {
          results.push({
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            matchType: 'Дата',
            label: date.date,
            detail: date.event,
          });
        }
      }
      for (const fig of lesson.figures) {
        if (fig.name.toLowerCase().includes(q) || fig.achievement.toLowerCase().includes(q)) {
          results.push({
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            matchType: 'Діяч',
            label: fig.name,
            detail: `${fig.role}. ${fig.achievement}`,
          });
        }
      }
      if (results.length >= 18) break;
    }
    return results.slice(0, 12);
  }, [searchQuery, eraFilter]);

  const selectedEntry: LibraryEntry | undefined = useMemo(
    () => LIBRARY_ENTRIES.find((e) => e.id === selectedEntryId),
    [selectedEntryId],
  );

  const quickDeck = filteredEntries.length > 0 ? filteredEntries : LIBRARY_ENTRIES;
  const activeQuickCard = quickDeck[quickIndex % quickDeck.length];

  const open60sMode = () => {
    setQuickIndex(0);
    setSecondsLeft(60);
    setTimerRunning(true);
    setQuickModeOpen(true);
  };

  if (selectedEntry) {
    const era = ERAS.find((e) => e.id === selectedEntry.eraId);
    const cat = LIBRARY_CATEGORIES.find((c) => c.id === selectedEntry.category);
    const isFav = favoriteIds.includes(selectedEntry.id);
    const chosenOpt = answerMap[selectedEntry.id];

    return (
      <div className="space-y-6 vh-reveal">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedEntryId(null)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#f1eadc] dark:bg-[#192840] text-sm font-semibold text-[#101b2d] dark:text-[#efe7d8] hover:brightness-95 transition-all min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>До бібліотеки VerHist</span>
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onToggleFavorite(selectedEntry.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors min-h-[44px] ${
                isFav
                  ? 'border-[#d6ad62] bg-[#fbf5e8] dark:bg-[#1e2d46] text-[#82632c] dark:text-[#d6ad62]'
                  : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-[#243044] dark:text-[#dce2eb] hover:border-[#d6ad62]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
              <span>{isFav ? 'В обраному' : 'Додати в обране'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onAskAi(
                  `Поглиб знання для НМТ за матеріалом «${selectedEntry.title}»: наведи типові тестові формулювання.`,
                  { topicTitle: selectedEntry.title },
                )
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-xs font-semibold text-[#101b2d] dark:text-[#efe7d8] hover:border-[#d6ad62] min-h-[44px]"
            >
              <MessageSquare className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
              <span>Запитати ШІ</span>
            </button>
          </div>
        </div>

        {/* Museum Editorial Article Card */}
        <article className="rounded-[24px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 sm:p-9 space-y-8 vh-shadow">
          <header className="space-y-3 border-b border-[#e9e1d3] dark:border-[#2a3b58] pb-6">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#82632c] dark:text-[#d6ad62]">
              <span>{cat?.label}</span>
              <span aria-hidden="true">·</span>
              <span>{era?.shortTitle}</span>
              {getEntryTopicNumbers(selectedEntry).length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {getEntryTopicNumbers(selectedEntry)
                      .map((n) => `Тема ${n}`)
                      .join(', ')}
                  </span>
                </>
              )}
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#101b2d] dark:text-[#fffdf8] leading-tight max-w-4xl">
              {selectedEntry.title}
            </h1>
            <p className="text-sm sm:text-base text-[#526075] dark:text-[#b4bfd0] max-w-3xl">
              {selectedEntry.subtitle}
            </p>
          </header>

          {/* Visual / Portrait / Real Monument & Map Plate with mandatory Authenticity Caption */}
          {selectedEntry.visual && (
            <figure className="rounded-2xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/55 dark:bg-[#0e1726] p-4 sm:p-5 space-y-3 max-w-3xl">
              {selectedEntry.visual.type === 'portrait-image' && selectedEntry.visual.imageUrl ? (
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxVisual({
                        imageUrl: selectedEntry.visual!.imageUrl!,
                        title: selectedEntry.title,
                        caption: selectedEntry.visual!.caption,
                        authenticityLabel: selectedEntry.visual!.authenticityLabel,
                        authenticityNote: selectedEntry.visual!.authenticityNote,
                      })
                    }
                    className="group relative shrink-0 rounded-xl overflow-hidden border-2 border-[#d6ad62] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
                    aria-label="Збільшити зображення портрета"
                  >
                    <img
                      src={selectedEntry.visual.imageUrl}
                      alt={selectedEntry.title}
                      referrerPolicy="no-referrer"
                      className="w-32 h-36 sm:w-40 sm:h-44 object-cover object-top group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute bottom-1.5 right-1.5 w-7 h-7 rounded-lg bg-[#101b2d]/80 text-white flex items-center justify-center opacity-85 group-hover:opacity-100">
                      <Maximize2 className="w-3.5 h-3.5" />
                    </span>
                  </button>
                  <div className="space-y-1.5 text-xs sm:text-sm">
                    <p className="font-bold text-[#101b2d] dark:text-[#fffdf8]">
                      Статус зображення:{' '}
                      <span className="text-[#82632c] dark:text-[#d6ad62]">
                        {selectedEntry.visual.authenticityLabel}
                      </span>
                    </p>
                    <p className="text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                      {selectedEntry.visual.authenticityNote}
                    </p>
                    <p className="text-[11px] text-[#718096] dark:text-[#98a6ba]">
                      Натисніть на зображення, щоб відкрити у повному розмірі.
                    </p>
                  </div>
                </div>
              ) : selectedEntry.visual.type === 'monument-photo' && selectedEntry.visual.imageUrl ? (
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxVisual({
                        imageUrl: selectedEntry.visual!.imageUrl!,
                        title: selectedEntry.title,
                        caption: selectedEntry.visual!.caption,
                        authenticityLabel: selectedEntry.visual!.authenticityLabel,
                        authenticityNote: selectedEntry.visual!.authenticityNote,
                      })
                    }
                    className="group relative w-full overflow-hidden rounded-xl border border-[#d6ad62]/60 bg-[#0d1727]/5 dark:bg-[#091220] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
                    aria-label="Збільшити фото пам’ятки"
                  >
                    <img
                      src={selectedEntry.visual.imageUrl}
                      alt={selectedEntry.title}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-[380px] object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                    <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#101b2d]/85 text-white text-[11px] font-semibold">
                      <Maximize2 className="w-3.5 h-3.5 text-[#d6ad62]" />
                      <span>Розглянути деталі</span>
                    </span>
                  </button>
                  {selectedEntry.visual.authenticityNote && (
                    <p className="text-xs text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                      {selectedEntry.visual.authenticityNote}
                    </p>
                  )}
                </div>
              ) : selectedEntry.visual.type === 'map-image' && selectedEntry.visual.imageUrl ? (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxVisual({
                        imageUrl: selectedEntry.visual!.imageUrl!,
                        title: selectedEntry.title,
                        caption: selectedEntry.visual!.caption,
                        authenticityLabel: selectedEntry.visual!.authenticityLabel,
                        authenticityNote: selectedEntry.visual!.authenticityNote,
                        isMap: true,
                      })
                    }
                    className="group relative w-full overflow-hidden rounded-xl border border-[#d6ad62]/60 bg-[#f4ecd9] dark:bg-[#0d1727] p-2 focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
                    aria-label="Збільшити історичну карту"
                  >
                    <img
                      src={selectedEntry.visual.imageUrl}
                      alt={selectedEntry.title}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-[420px] object-contain mx-auto rounded-lg"
                    />
                    <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#101b2d]/85 text-white text-[11px] font-semibold">
                      <Maximize2 className="w-3.5 h-3.5 text-[#d6ad62]" />
                      <span>Збільшити карту</span>
                    </span>
                  </button>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-[#526075] dark:text-[#b4bfd0] leading-relaxed flex-1 min-w-[220px]">
                      {selectedEntry.visual.authenticityNote}
                    </p>
                    <button
                      type="button"
                      onClick={onOpenAtlas}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-xs font-bold min-h-[38px] shrink-0"
                    >
                      <MapIcon className="w-4 h-4" />
                      <span>Інтерактивний Атлас</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-[#243044] dark:text-[#e5dec9]">
                    Перегляньте просторову зміну кордонів та маршрути походів на інтерактивній карті.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenAtlas}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-xs font-bold min-h-[40px]"
                  >
                    <MapIcon className="w-4 h-4" />
                    <span>Відкрити Атлас</span>
                  </button>
                </div>
              )}

              <figcaption className="text-xs text-[#718096] dark:text-[#b4bfd0] border-t border-[#e9e1d3] dark:border-[#2a3b58] pt-2.5 flex flex-wrap items-center justify-between gap-2">
                <span>{selectedEntry.visual.caption}</span>
                {selectedEntry.visual.authenticityLabel && (
                  <strong className="text-[#82632c] dark:text-[#d6ad62]">
                    {selectedEntry.visual.authenticityLabel}
                  </strong>
                )}
              </figcaption>
            </figure>
          )}

          {/* Theory Prose */}
          <section className="space-y-4 max-w-3xl">
            <h2 className="font-display text-xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
              Розгорнута теорія
            </h2>
            <div className="space-y-3.5 text-[15px] sm:text-base text-[#243044] dark:text-[#e5dec9] leading-[1.75]">
              {selectedEntry.theory.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>
          </section>

          {/* Optional Document Excerpt */}
          {selectedEntry.documentExcerpt && (
            <section className="rounded-2xl border border-[#d6ad62]/60 bg-[#fbf5e8] dark:bg-[#19273f] p-5 sm:p-6 space-y-2.5 max-w-3xl">
              <p className="text-xs font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
                {selectedEntry.documentExcerpt.title}
              </p>
              <blockquote className="font-display text-base sm:text-lg italic text-[#101b2d] dark:text-[#fffdf8] leading-relaxed">
                {selectedEntry.documentExcerpt.quote}
              </blockquote>
              <p className="text-xs text-[#718096] dark:text-[#b4bfd0]">
                {selectedEntry.documentExcerpt.attribution}
              </p>
            </section>
          )}

          {/* Optional Comparative Table */}
          {selectedEntry.table && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8]">
                Порівняльна таблиця
              </h2>
              <div className="overflow-x-auto rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58]">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-[#f4ecd9] dark:bg-[#18263e] text-[#101b2d] dark:text-[#d6ad62]">
                    <tr>
                      {selectedEntry.table.headers.map((h) => (
                        <th key={h} className="px-4 py-3 font-bold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e9e1d3] dark:divide-[#2a3b58]">
                    {selectedEntry.table.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="bg-[#fffdf8] dark:bg-[#111c2e]">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-4 py-3 leading-relaxed ${
                              cIdx === 0
                                ? 'font-semibold text-[#101b2d] dark:text-[#fffdf8]'
                                : 'text-[#243044] dark:text-[#e5dec9]'
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Dates & Figures Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <section className="rounded-2xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
                <span>Найважливіші дати</span>
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm">
                {selectedEntry.keyDates.map((d) => (
                  <li key={`${d.date}-${d.event}`} className="flex items-start gap-2.5">
                    <span className="font-mono-num font-bold text-[#82632c] dark:text-[#d6ad62] shrink-0">
                      {d.date}
                    </span>
                    <span className="text-[#243044] dark:text-[#e5dec9]">{d.event}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] p-5 space-y-3">
              <h3 className="font-display text-base font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
                <Users className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
                <span>Ключові історичні діячі</span>
              </h3>
              <ul className="space-y-1.5 text-xs sm:text-sm text-[#243044] dark:text-[#e5dec9]">
                {selectedEntry.figures.map((fig) => (
                  <li key={fig}>• {fig}</li>
                ))}
              </ul>
            </section>
          </div>

          {/* Causes & Consequences */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <section className="rounded-2xl border border-[#e9e1d3] dark:border-[#2a3b58] p-5 space-y-2.5">
              <h3 className="font-display text-base font-bold text-[#101b2d] dark:text-[#fffdf8]">
                Причини та передумови
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm text-[#243044] dark:text-[#e5dec9] leading-relaxed">
                {selectedEntry.causes.map((c, idx) => (
                  <li key={idx}>• {c}</li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-[#e9e1d3] dark:border-[#2a3b58] p-5 space-y-2.5">
              <h3 className="font-display text-base font-bold text-[#101b2d] dark:text-[#fffdf8]">
                Наслідки та значення
              </h3>
              <ul className="space-y-2 text-xs sm:text-sm text-[#243044] dark:text-[#e5dec9] leading-relaxed">
                {selectedEntry.consequences.map((c, idx) => (
                  <li key={idx}>• {c}</li>
                ))}
              </ul>
            </section>
          </div>

          {/* Summary */}
          <section className="rounded-2xl border border-[#d6ad62]/70 bg-[#fbf5e8] dark:bg-[#18263f] p-5 space-y-1.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
              Короткий підсумок
            </p>
            <p className="text-sm sm:text-base font-medium text-[#101b2d] dark:text-[#fffdf8] leading-relaxed">
              {selectedEntry.summary}
            </p>
          </section>

          {/* Interactive Control Question */}
          <section className="rounded-2xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] p-5 space-y-3.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
              Контрольне запитання для самоперевірки
            </p>
            <h3 className="font-display text-base sm:text-lg font-bold text-[#101b2d] dark:text-[#fffdf8]">
              {selectedEntry.checkQuestion.prompt}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {selectedEntry.checkQuestion.options.map((opt, idx) => {
                const answered = chosenOpt !== undefined;
                const isPicked = chosenOpt === idx;
                const isCorrect = idx === selectedEntry.checkQuestion.correctIndex;
                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={answered}
                    onClick={() =>
                      setAnswerMap((prev) => ({ ...prev, [selectedEntry.id]: idx }))
                    }
                    className={`text-left px-4 py-3 rounded-xl border text-xs sm:text-sm font-medium transition-colors min-h-[44px] flex items-center justify-between gap-2 ${
                      !answered
                        ? 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] hover:border-[#d6ad62]'
                        : isCorrect
                        ? 'border-[#477b62] bg-[#e8f0e9] dark:bg-[#173326] text-[#1f4230] dark:text-[#98e4be] font-semibold'
                        : isPicked
                        ? 'border-[#b85c52] bg-[#f8e6e4] dark:bg-[#3a1f1d] text-[#6d2922] dark:text-[#f8bcbc]'
                        : 'border-[#e9e1d3] dark:border-[#2a3b58] opacity-60'
                    }`}
                  >
                    <span>{opt}</span>
                    {answered && isCorrect && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                    {answered && isPicked && !isCorrect && <XCircle className="w-4 h-4 shrink-0" />}
                  </button>
                );
              })}
            </div>
            {chosenOpt !== undefined && (
              <p className="text-xs sm:text-sm text-[#243044] dark:text-[#e5dec9] pt-1 leading-relaxed">
                {selectedEntry.checkQuestion.explanation}
              </p>
            )}
          </section>

          {/* Verified Sources + Linked Topic */}
          <footer className="border-t border-[#e9e1d3] dark:border-[#2a3b58] pt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#718096] dark:text-[#b4bfd0]">
                Перевірені джерела
              </p>
              <ul className="space-y-1 text-xs text-[#526075] dark:text-[#b4bfd0]">
                {selectedEntry.sources.map((src) => (
                  <li key={src.title} className="flex flex-wrap items-center gap-1.5">
                    <span>{src.title} — {src.reference}</span>
                    {src.url && (
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 text-[#82632c] dark:text-[#d6ad62] font-semibold hover:underline"
                      >
                        <span>Джерело</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </div>

            {selectedEntry.linkedLessonId && (
              <button
                type="button"
                onClick={() => onOpenLesson(selectedEntry.linkedLessonId!)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-xs sm:text-sm font-bold hover:brightness-110 transition-all min-h-[44px] shrink-0"
              >
                <BookOpen className="w-4 h-4" />
                <span>Відкрити повну тему НМТ</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </footer>
        </article>

        {/* Fullscreen Visual Zoom Lightbox */}
        {lightboxVisual && (
          <div
            className="fixed inset-0 z-50 bg-[#0b1320]/85 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={lightboxVisual.title}
            onClick={() => setLightboxVisual(null)}
          >
            <div
              className="vh-modal-pop max-w-4xl w-full rounded-2xl border border-[#d6ad62]/70 bg-[#fffdf8] dark:bg-[#131f33] p-4 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-display text-lg sm:text-xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
                    {lightboxVisual.title}
                  </h2>
                  <p className="text-xs text-[#718096] dark:text-[#b4bfd0] mt-0.5">
                    {lightboxVisual.caption}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxVisual(null)}
                  aria-label="Закрити збільшене зображення"
                  className="w-9 h-9 rounded-lg border border-[#e9e1d3] dark:border-[#2a3b58] flex items-center justify-center text-[#101b2d] dark:text-[#efe7d8] hover:border-[#d6ad62] shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="rounded-xl overflow-hidden border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f4ecd9]/60 dark:bg-[#0b1320] flex items-center justify-center p-2">
                <img
                  src={lightboxVisual.imageUrl}
                  alt={lightboxVisual.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[68vh] w-auto max-w-full object-contain rounded-lg"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#526075] dark:text-[#b4bfd0]">
                <span>{lightboxVisual.authenticityNote}</span>
                {lightboxVisual.authenticityLabel && (
                  <strong className="text-[#82632c] dark:text-[#d6ad62] shrink-0">
                    {lightboxVisual.authenticityLabel}
                  </strong>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6 vh-reveal">
      {/* Header Banner */}
      <section className="rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5 vh-shadow">
        <div className="space-y-2 max-w-3xl">
          <p className="font-condensed text-xs font-semibold uppercase tracking-[0.2em] text-[#82632c] dark:text-[#d6ad62]">
            Академічна база знань НМТ
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
            Бібліотека <span className="font-editorial italic text-[#82632c] dark:text-[#d6ad62]">VerHist</span>
          </h1>
          <p className="text-sm sm:text-base text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
            Усі 32 теми й 6 оглядів, 128 історичних постатей та їхні портрети, першоджерела, культурні пам’ятки, карти й хронологія за програмою НМТ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={open60sMode}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#d6ad62] text-[#101b2d] text-sm font-bold hover:brightness-105 transition-all min-h-[44px] whitespace-nowrap"
          >
            <Timer className="w-4 h-4" />
            <span>Запам’ятати за 60 секунд</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveCategory((prev) => (prev === 'favorites' ? 'all' : 'favorites'))
            }
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border text-sm font-semibold transition-colors min-h-[44px] whitespace-nowrap ${
              activeCategory === 'favorites'
                ? 'border-[#d6ad62] bg-[#101b2d] dark:bg-[#1e2d46] text-[#d6ad62]'
                : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/60 dark:bg-[#0e1726] text-[#243044] dark:text-[#efe7d8]'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            <span>Обране ({favoriteIds.length})</span>
          </button>
        </div>
      </section>

      {/* 60-Second Rapid Revision Deck */}
      {quickModeOpen && activeQuickCard && (
        <section className="vh-modal-pop rounded-[22px] border-2 border-[#d6ad62] bg-[#101b2d] text-white p-6 sm:p-7 space-y-5 vh-shadow">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Clock className="w-5 h-5 text-[#d6ad62]" />
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#d6ad62]">
                  Експрес-повторення · Картка {(quickIndex % quickDeck.length) + 1} із {quickDeck.length}
                </p>
                <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                  {activeQuickCard.title}
                </h2>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono-num text-xl font-bold text-[#d6ad62] tabular-nums px-3 py-1 rounded-lg bg-white/10">
                {String(secondsLeft).padStart(2, '0')} с
              </span>
              <button
                type="button"
                onClick={() => setTimerRunning((r) => !r)}
                aria-label={timerRunning ? 'Пауза' : 'Продовжити'}
                className="w-9 h-9 rounded-lg border border-white/20 bg-white/10 hover:border-[#d6ad62] flex items-center justify-center"
              >
                {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  setSecondsLeft(60);
                  setTimerRunning(true);
                }}
                aria-label="Скинути таймер на 60 секунд"
                className="w-9 h-9 rounded-lg border border-white/20 bg-white/10 hover:border-[#d6ad62] flex items-center justify-center"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuickModeOpen(false);
                  setTimerRunning(false);
                }}
                className="px-3 py-1.5 rounded-lg border border-white/20 text-xs font-semibold hover:border-[#d6ad62] min-h-[36px]"
              >
                Закрити
              </button>
            </div>
          </div>

          <div key={activeQuickCard.id} className="vh-panel-open grid grid-cols-1 md:grid-cols-2 gap-4">
            <ul className="space-y-2 text-sm text-[#e5dec9] bg-white/5 rounded-xl p-4 border border-white/10">
              {activeQuickCard.quick60s.map((point, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-[#d6ad62] font-bold">✦</span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <div className="rounded-xl p-4 bg-white/5 border border-white/10 space-y-3">
              {activeQuickCard.visual?.imageUrl && (
                <div className="rounded-lg overflow-hidden border border-white/15 bg-[#0a1322] p-1">
                  <img
                    src={activeQuickCard.visual.imageUrl}
                    alt={activeQuickCard.title}
                    referrerPolicy="no-referrer"
                    className={`w-full h-36 rounded ${
                      activeQuickCard.visual.type === 'map-image'
                        ? 'object-contain'
                        : activeQuickCard.visual.type === 'portrait-image'
                        ? 'object-cover object-top'
                        : 'object-cover'
                    }`}
                  />
                </div>
              )}
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[#d6ad62]">
                  Головний висновок
                </p>
                <p className="text-sm text-white/90 leading-relaxed">{activeQuickCard.summary}</p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setQuickIndex((i) => (i - 1 + quickDeck.length) % quickDeck.length)
                }
                className="px-3.5 py-2 rounded-xl border border-white/20 text-xs font-semibold hover:border-[#d6ad62] min-h-[40px]"
              >
                ← Попередня
              </button>
              <button
                type="button"
                onClick={() => setQuickIndex((i) => (i + 1) % quickDeck.length)}
                className="px-4 py-2 rounded-xl bg-[#d6ad62] text-[#101b2d] text-xs font-bold hover:brightness-105 min-h-[40px]"
              >
                Наступна картка →
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                setQuickModeOpen(false);
                setSelectedEntryId(activeQuickCard.id);
              }}
              className="text-xs font-semibold text-[#d6ad62] hover:underline"
            >
              Відкрити повний матеріал →
            </button>
          </div>
        </section>
      )}

      {/* Search + Category & Era Controls */}
      <section className="space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Пошук за іменем, датою, подією або терміном (напр. 1648, магдебурзьке, Грушевський)..."
              className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-sm text-[#243044] dark:text-[#efe7d8] placeholder:text-[#718096] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
            />
          </div>

          <select
            aria-label="Фільтр за епохою"
            value={eraFilter}
            onChange={(e) => setEraFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="h-11 px-3.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-sm text-[#243044] dark:text-[#efe7d8] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
          >
            <option value="all">Усі історичні епохи</option>
            {ERAS.map((era) => (
              <option key={era.id} value={era.id}>
                {era.shortTitle}
              </option>
            ))}
          </select>

          <select
            aria-label="Фільтр за темою НМТ"
            value={topicFilter}
            onChange={(e) =>
              setTopicFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            className="h-11 px-3.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-sm text-[#243044] dark:text-[#efe7d8] focus:outline-none focus:ring-2 focus:ring-[#d6ad62] max-w-full md:max-w-[240px]"
          >
            <option value="all">Усі 32 теми НМТ</option>
            {topicOptions.map((topic) => (
              <option key={topic.id} value={topic.number}>
                Тема {topic.number}. {topic.title}
              </option>
            ))}
          </select>
        </div>

        {/* 10 Categories Horizontal Scroll / Wrap */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
              activeCategory === 'all'
                ? 'border-[#b68a42] bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-[#526075] dark:text-[#b4bfd0] hover:border-[#d6ad62]'
            }`}
          >
            Усі категорії ({LIBRARY_ENTRIES.length})
          </button>
          {LIBRARY_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveCategory(cat.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                activeCategory === cat.id
                  ? 'border-[#b68a42] bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                  : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-[#526075] dark:text-[#b4bfd0] hover:border-[#d6ad62]'
              }`}
            >
              {cat.label} ({categoryCounts[cat.id] ?? 0})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#718096] dark:text-[#b4bfd0]">
          <span>
            Знайдено матеріалів: <strong className="text-[#101b2d] dark:text-[#fffdf8] tabular-nums">{filteredEntries.length}</strong>
            {filteredEntries.length > visibleEntries.length && (
              <> · показано {visibleEntries.length}</>
            )}
          </span>
          {(activeCategory !== 'all' || eraFilter !== 'all' || topicFilter !== 'all' || searchQuery.trim() !== '') && (
            <button
              type="button"
              onClick={() => {
                setActiveCategory('all');
                setEraFilter('all');
                setTopicFilter('all');
                setSearchQuery('');
              }}
              className="font-semibold text-[#82632c] dark:text-[#d6ad62] hover:underline"
            >
              Скинути фільтри
            </button>
          )}
        </div>
      </section>

      {/* Curated Library Cards */}
      {filteredEntries.length === 0 ? (
        <div className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-8 text-center space-y-2 vh-shadow">
          <p className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8]">
            {activeCategory === 'favorites'
              ? 'Список обраного поки порожній'
              : 'За цим запитом у каталозі статей не знайдено'}
          </p>
          <p className="text-sm text-[#718096] dark:text-[#b4bfd0]">
            {activeCategory === 'favorites'
              ? 'Натисніть на закладку біля будь-якого матеріалу бібліотеки, щоб зберегти його для швидкого повторення.'
              : 'Спробуйте змінити категорію, період, тему або скористайтеся збігами з тем нижче.'}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {visibleEntries.map((entry) => {
              const cat = LIBRARY_CATEGORIES.find((c) => c.id === entry.category);
              const era = ERAS.find((e) => e.id === entry.eraId);
              const entryTopics = getEntryTopicNumbers(entry);
              const isFav = favoriteIds.includes(entry.id);
              return (
                <article
                  key={entry.id}
                  className="group rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 flex flex-col justify-between gap-4 hover:border-[#d6ad62] transition-all vh-shadow"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs font-semibold text-[#82632c] dark:text-[#d6ad62]">
                        {cat?.label} · {era?.shortTitle}
                        {entryTopics.length > 0 &&
                          (entryTopics.length > 3
                            ? ` · Теми ${entryTopics[0]}–${entryTopics[entryTopics.length - 1]}`
                            : ` · Тема ${entryTopics.join(', ')}`)}
                      </span>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(entry.id)}
                      aria-label={isFav ? 'Прибрати з обраного' : 'Додати в обране'}
                      className={`p-1.5 rounded-lg transition-colors ${
                        isFav
                          ? 'text-[#82632c] dark:text-[#d6ad62]'
                          : 'text-[#9aa5b5] hover:text-[#82632c] dark:hover:text-[#d6ad62]'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {entry.visual?.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setSelectedEntryId(entry.id)}
                      className={`w-full overflow-hidden rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] block ${
                        entry.visual.type === 'map-image'
                          ? 'bg-[#f4ecd9] dark:bg-[#0d1727] p-1.5'
                          : 'bg-[#0e1726]/5'
                      }`}
                    >
                      <img
                        src={entry.visual.imageUrl}
                        alt={entry.title}
                        referrerPolicy="no-referrer"
                        className={`w-full h-40 transition-transform duration-300 group-hover:scale-[1.03] ${
                          entry.visual.type === 'map-image'
                            ? 'object-contain'
                            : entry.visual.type === 'portrait-image'
                            ? 'object-cover object-top'
                            : 'object-cover'
                        }`}
                      />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedEntryId(entry.id)}
                    className="text-left space-y-1.5 w-full"
                  >
                    <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] group-hover:text-[#82632c] dark:group-hover:text-[#d6ad62] transition-colors leading-snug">
                      {entry.title}
                    </h2>
                    <p className="text-xs text-[#718096] dark:text-[#b4bfd0] line-clamp-2 leading-relaxed">
                      {entry.summary}
                    </p>
                  </button>

                  {entry.visual?.authenticityLabel && (
                    <p className="text-[11px] font-semibold text-[#526075] dark:text-[#b4bfd0] border-t border-[#e9e1d3] dark:border-[#2a3b58] pt-2">
                      Джерело образу: {entry.visual.authenticityLabel}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#e9e1d3] dark:border-[#2a3b58] text-xs">
                  <span className="text-[#718096] dark:text-[#b4bfd0] tabular-nums">
                    {entry.keyDates.length} дат · контрольний тест
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedEntryId(entry.id)}
                    className="inline-flex items-center gap-1 font-bold text-[#101b2d] dark:text-[#d6ad62] hover:underline whitespace-nowrap"
                  >
                    <span>Читати</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </article>
            );
          })}
          </div>

          {filteredEntries.length > visibleLimit && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + 24)}
                className="px-5 py-2.5 rounded-xl border border-[#d6ad62] bg-[#fffdf8] dark:bg-[#131f33] text-sm font-bold text-[#101b2d] dark:text-[#d6ad62] hover:bg-[#fbf5e8] dark:hover:bg-[#1a2942] transition-colors min-h-[44px]"
              >
                Показати ще (залишилось {filteredEntries.length - visibleLimit})
              </button>
              <button
                type="button"
                onClick={() => setVisibleLimit(filteredEntries.length)}
                className="px-4 py-2.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/60 dark:bg-[#0e1726] text-xs font-semibold text-[#526075] dark:text-[#b4bfd0] hover:border-[#d6ad62] min-h-[44px]"
              >
                Показати всі ({filteredEntries.length})
              </button>
            </div>
          )}
        </div>
      )}

      {/* Deep Search Cross-Index Across All 32 NMT Topics */}
      {curriculumMatches.length > 0 && (
        <section className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-6 space-y-4 vh-shadow">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
            <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8]">
              Знайдено у довідниках 32 тем НМТ ({curriculumMatches.length})
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {curriculumMatches.map((m, idx) => (
              <div
                key={`${m.lessonId}-${m.label}-${idx}`}
                className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] p-3.5 flex flex-col justify-between gap-2"
              >
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-[#82632c] dark:text-[#d6ad62]">
                    {m.matchType} · {m.lessonTitle}
                  </p>
                  <p className="font-display text-sm font-bold text-[#101b2d] dark:text-[#fffdf8]">
                    {m.label}
                  </p>
                  <p className="text-xs text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                    {m.detail}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenLesson(m.lessonId)}
                  className="text-left text-xs font-bold text-[#101b2d] dark:text-[#d6ad62] hover:underline w-fit"
                >
                  Перейти до теми →
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
