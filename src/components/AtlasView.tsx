import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Compass,
  Crosshair,
  Flag,
  HelpCircle,
  Landmark,
  Map as MapIcon,
  Maximize2,
  MessageSquare,
  RotateCcw,
  ScrollText,
  Swords,
  Users,
  X,
  XCircle,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { getPortraitForFigureName, type TopicFigurePortrait } from '../data/allTopicPortraits';
import { ATLAS_MAPS } from '../data/atlasMaps';
import type {
  AiChatContext,
  AtlasArchivalMap,
  AtlasMapQuestion,
  AtlasMarker,
  AtlasMarkerKind,
  AtlasPeriodMap,
  AtlasTerritoryPolygon,
  QuizAttemptSummary,
} from '../types';

interface AtlasViewProps {
  completedAtlasIds: string[];
  atlasQuizBest?: { score: number; total: number; lastUpdated: string };
  onCompleteTask: (taskId: string, mapTitle: string) => void;
  onRecordAttempt: (summary: QuizAttemptSummary) => void;
  onAskAi: (prompt: string, context?: AiChatContext) => void;
}

type AtlasMode = 'explore' | 'locate' | 'quiz';

const MARKER_LABELS: Record<AtlasMarkerKind, string> = {
  city: 'Місто / центр',
  battle: 'Битва',
  treaty: 'Договір / подія',
  uprising: 'Повстання / рух',
  campaign: 'Похід / подія',
};

function MarkerKindIcon({ kind, className = 'w-3.5 h-3.5' }: { kind: AtlasMarkerKind; className?: string }) {
  switch (kind) {
    case 'battle':
      return <Swords className={className} />;
    case 'treaty':
      return <ScrollText className={className} />;
    case 'uprising':
      return <Flag className={className} />;
    case 'campaign':
      return <Compass className={className} />;
    default:
      return <Landmark className={className} />;
  }
}

export const AtlasView: React.FC<AtlasViewProps> = ({
  completedAtlasIds,
  atlasQuizBest,
  onCompleteTask,
  onRecordAttempt,
  onAskAi,
}) => {
  const [selectedMapId, setSelectedMapId] = useState<string>(ATLAS_MAPS[0].id);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState<number>(0);
  const [mode, setMode] = useState<AtlasMode>('explore');
  const [kindFilter, setKindFilter] = useState<AtlasMarkerKind | 'all'>('all');
  const [selectedMarker, setSelectedMarker] = useState<AtlasMarker | null>(
    ATLAS_MAPS[0].markers[0] ?? null,
  );
  const [selectedTerritory, setSelectedTerritory] = useState<AtlasTerritoryPolygon | null>(null);
  const [archivalZoomOpen, setArchivalZoomOpen] = useState(false);
  const [activeFigureModal, setActiveFigureModal] = useState<TopicFigurePortrait | null>(null);

  // Real-map zoom & pan state
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({
    active: false,
    moved: false,
    startX: 0,
    startY: 0,
    origX: 0,
    origY: 0,
  });

  // Interactive map-reading practice state
  const [locateIdx, setLocateIdx] = useState(0);
  const [locatePickedOption, setLocatePickedOption] = useState<number | null>(null);
  const [locateFeedback, setLocateFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Map-based NMT quiz state
  const [quizScope, setQuizScope] = useState<'current' | 'all'>('all');
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizSelectedOpt, setQuizSelectedOpt] = useState<number | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizFinished, setQuizFinished] = useState(false);

  const currentMap: AtlasPeriodMap = useMemo(
    () => ATLAS_MAPS.find((m) => m.id === selectedMapId) ?? ATLAS_MAPS[0],
    [selectedMapId],
  );

  const allQuizItems: Array<{ map: AtlasPeriodMap; q: AtlasMapQuestion }> = useMemo(() => {
    if (quizScope === 'current') {
      return currentMap.quizQuestions.map((q) => ({ map: currentMap, q }));
    }
    return ATLAS_MAPS.flatMap((m) => m.quizQuestions.map((q) => ({ map: m, q })));
  }, [quizScope, currentMap]);

  const activeQuizItem = allQuizItems[quizIdx];
  const displayMap: AtlasPeriodMap =
    mode === 'quiz' && activeQuizItem ? activeQuizItem.map : currentMap;

  const variants: AtlasArchivalMap[] = useMemo(() => {
    if (displayMap.archivalVariants && displayMap.archivalVariants.length > 0) {
      return displayMap.archivalVariants;
    }
    return [displayMap.archivalMap];
  }, [displayMap]);

  const activeVariant: AtlasArchivalMap =
    variants[selectedVariantIdx] ?? variants[0] ?? displayMap.archivalMap;

  const linkedFigures = useMemo(() => {
    return displayMap.linkedFigureNames
      .map((name) => getPortraitForFigureName(name))
      .filter((fig): fig is TopicFigurePortrait => Boolean(fig));
  }, [displayMap]);

  const visibleMarkers = useMemo(() => {
    if (mode !== 'explore' || kindFilter === 'all') return displayMap.markers;
    return displayMap.markers.filter((m) => m.kind === kindFilter);
  }, [displayMap, kindFilter, mode]);

  const resetViewport = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const handleSelectMap = (mapId: string) => {
    const next = ATLAS_MAPS.find((m) => m.id === mapId) ?? ATLAS_MAPS[0];
    setSelectedMapId(next.id);
    setSelectedVariantIdx(0);
    setSelectedMarker(next.markers[0] ?? null);
    setSelectedTerritory(null);
    setLocateIdx(0);
    setLocatePickedOption(null);
    setLocateFeedback(null);
    resetViewport();
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragRef.current.moved = true;
    }
    const limit = 260 * zoom;
    setPan({
      x: Math.max(-limit, Math.min(limit, dragRef.current.origX + dx)),
      y: Math.max(-limit, Math.min(limit, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const currentLocateTask = currentMap.locateTasks[locateIdx] ?? currentMap.locateTasks[0];

  const handleChooseLocateOption = (optIdx: number) => {
    if (!currentLocateTask || currentLocateTask.options === undefined) return;
    setLocatePickedOption(optIdx);
    const isCorrect = optIdx === (currentLocateTask.correctOptionIndex ?? 0);
    if (isCorrect) {
      onCompleteTask(currentLocateTask.id, currentMap.title);
      setLocateFeedback({
        ok: true,
        message:
          currentLocateTask.explanation ??
          `Правильно! Відповідь «${currentLocateTask.options[optIdx]}» відповідає цій історичній карті.`,
      });
    } else {
      setLocateFeedback({
        ok: false,
        message: `Спробуйте ще раз. Підказка: ${currentLocateTask.hint}`,
      });
    }
  };

  const startQuiz = (scope: 'current' | 'all') => {
    setQuizScope(scope);
    setMode('quiz');
    setSelectedVariantIdx(0);
    setQuizIdx(0);
    setQuizSelectedOpt(null);
    setQuizAnswers({});
    setQuizFinished(false);
    resetViewport();
  };

  const handleChooseQuizOption = (idx: number) => {
    if (!activeQuizItem || quizSelectedOpt !== null) return;
    setQuizSelectedOpt(idx);
    setQuizAnswers((prev) => ({ ...prev, [activeQuizItem.q.id]: idx }));
  };

  const handleNextQuizQuestion = () => {
    if (quizIdx + 1 < allQuizItems.length) {
      const nextIdx = quizIdx + 1;
      setQuizIdx(nextIdx);
      setSelectedVariantIdx(0);
      resetViewport();
      const nextQ = allQuizItems[nextIdx]?.q;
      setQuizSelectedOpt(nextQ && quizAnswers[nextQ.id] !== undefined ? quizAnswers[nextQ.id] : null);
    } else {
      const correctCount = allQuizItems.filter(
        ({ q }) => quizAnswers[q.id] === q.correctIndex,
      ).length;
      const eraBreakdown: Record<number, { correct: number; total: number }> = {};
      for (const { map, q } of allQuizItems) {
        if (!eraBreakdown[map.eraId]) {
          eraBreakdown[map.eraId] = { correct: 0, total: 0 };
        }
        eraBreakdown[map.eraId].total += 1;
        if (quizAnswers[q.id] === q.correctIndex) {
          eraBreakdown[map.eraId].correct += 1;
        }
      }
      onRecordAttempt({
        id: `atlas-quiz-${Date.now()}`,
        mode: 'atlas',
        title:
          quizScope === 'current'
            ? `Атлас: ${currentMap.title}`
            : 'Комплексний картографічний тест НМТ',
        score: correctCount,
        total: allQuizItems.length,
        completedAt: new Date().toISOString(),
        eraBreakdown,
      });
      setQuizFinished(true);
    }
  };

  const totalLocateTasks = useMemo(
    () => ATLAS_MAPS.reduce((acc, m) => acc + m.locateTasks.length, 0),
    [],
  );

  return (
    <div className="space-y-6 vh-reveal">
      {/* Header */}
      <section className="rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5 vh-shadow">
        <div className="space-y-2 max-w-3xl">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#82632c] dark:text-[#d6ad62]">
            Атлас реальних історичних карт
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
            Історія на реальних картах
          </h1>
          <p className="text-sm sm:text-base text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
            Автентичні архівні гравюри XVII–XX ст. та академічні історичні карти від Скіфії до сучасності, пов’язані з портретами історичних діячів програми НМТ.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[#526075] dark:text-[#b4bfd0] shrink-0">
          <div>
            <span className="block text-[11px] text-[#718096] dark:text-[#98a6ba]">
              Періодів в атласі
            </span>
            <strong className="font-mono-num text-base text-[#101b2d] dark:text-[#fffdf8] tabular-nums">
              {ATLAS_MAPS.length} епох
            </strong>
          </div>
          <div className="h-8 w-px bg-[#e9e1d3] dark:bg-[#2a3b58]" />
          <div>
            <span className="block text-[11px] text-[#718096] dark:text-[#98a6ba]">
              Картографічний практикум
            </span>
            <strong className="font-mono-num text-base text-[#82632c] dark:text-[#d6ad62] tabular-nums">
              {completedAtlasIds.length}/{totalLocateTasks}
            </strong>
          </div>
          {atlasQuizBest && (
            <>
              <div className="h-8 w-px bg-[#e9e1d3] dark:bg-[#2a3b58]" />
              <div>
                <span className="block text-[11px] text-[#718096] dark:text-[#98a6ba]">
                  Рекорд тесту карт
                </span>
                <strong className="font-mono-num text-base text-[#477b62] dark:text-[#78d2a4] tabular-nums">
                  {atlasQuizBest.score}/{atlasQuizBest.total}
                </strong>
              </div>
            </>
          )}
        </div>
      </section>

      {/* Mode Switcher + Period Selector */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#fffdf8] dark:bg-[#131f33] border border-[#e9e1d3] dark:border-[#2a3b58] overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setMode('explore')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                mode === 'explore'
                  ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                  : 'text-[#526075] dark:text-[#b4bfd0] hover:text-[#101b2d] dark:hover:text-white'
              }`}
            >
              <MapIcon className="w-4 h-4" />
              <span>Дослідження карти</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('locate');
                setLocatePickedOption(null);
                setLocateFeedback(null);
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                mode === 'locate'
                  ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                  : 'text-[#526075] dark:text-[#b4bfd0] hover:text-[#101b2d] dark:hover:text-white'
              }`}
            >
              <Crosshair className="w-4 h-4" />
              <span>Практикум по карті</span>
            </button>
            <button
              type="button"
              onClick={() => startQuiz('all')}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                mode === 'quiz'
                  ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                  : 'text-[#526075] dark:text-[#b4bfd0] hover:text-[#101b2d] dark:hover:text-white'
              }`}
            >
              <HelpCircle className="w-4 h-4" />
              <span>Тест за картами</span>
            </button>
          </div>

          {mode === 'explore' && (
            <div className="flex items-center gap-1.5 overflow-x-auto max-w-full pb-1">
              {(
                [
                  { id: 'all', label: 'Усі об’єкти' },
                  { id: 'city', label: 'Міста' },
                  { id: 'battle', label: 'Битви' },
                  { id: 'treaty', label: 'Договори й події' },
                  { id: 'uprising', label: 'Повстання' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setKindFilter(f.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                    kindFilter === f.id
                      ? 'border-[#b68a42] bg-[#f3ead7] dark:bg-[#1e2f4a] text-[#101b2d] dark:text-[#d6ad62]'
                      : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-[#526075] dark:text-[#b4bfd0] hover:border-[#d6ad62]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Historical Periods Selector */}
        {mode !== 'quiz' && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {ATLAS_MAPS.map((m) => {
              const active = m.id === currentMap.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => handleSelectMap(m.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all whitespace-nowrap shrink-0 min-h-[42px] ${
                    active
                      ? 'border-[#b68a42] bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                      : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-[#243044] dark:text-[#dce2eb] hover:border-[#d6ad62]'
                  }`}
                >
                  <span className="font-mono-num mr-1.5 opacity-80">{m.periodLabel}</span>
                  <span>
                    · {m.title.split('(')[0].trim().slice(0, 26)}
                    {m.title.split('(')[0].trim().length > 26 ? '…' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Main Split Stage: Real Historical Map Viewport + Curatorial / Practice / Quiz Deck */}
      <div
        key={`${mode}:${displayMap.id}`}
        className="vh-panel-open grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch"
      >
        {/* Real Map Canvas */}
        <section className="lg:col-span-8 rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-4 sm:p-5 flex flex-col justify-between gap-4 vh-shadow">
          {/* Map Title, Variant Switcher & Zoom Controls */}
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#82632c] dark:text-[#d6ad62] font-semibold">
                <span className="font-mono-num">{activeVariant.dateLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{activeVariant.authenticityLabel}</span>
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#101b2d] dark:text-[#fffdf8] leading-snug">
                {activeVariant.title}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {variants.length > 1 && (
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[#f4ecd9] dark:bg-[#0e1726] border border-[#e9e1d3] dark:border-[#2a3b58] mr-1">
                  {variants.map((variant, vIdx) => (
                    <button
                      key={variant.id ?? variant.title}
                      type="button"
                      onClick={() => {
                        setSelectedVariantIdx(vIdx);
                        resetViewport();
                      }}
                      className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                        selectedVariantIdx === vIdx
                          ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                          : 'text-[#526075] dark:text-[#b4bfd0] hover:text-[#101b2d] dark:hover:text-white'
                      }`}
                    >
                      {variant.label ?? `Карта ${vIdx + 1}`}
                    </button>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(1, Number((z - 0.35).toFixed(2))))}
                aria-label="Зменшити масштаб карти"
                className="w-9 h-9 rounded-lg border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/60 dark:bg-[#0e1726] text-[#101b2d] dark:text-[#efe7d8] hover:border-[#d6ad62] flex items-center justify-center"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="font-mono-num text-xs font-semibold text-[#526075] dark:text-[#b4bfd0] w-11 text-center tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3, Number((z + 0.35).toFixed(2))))}
                aria-label="Збільшити масштаб карти"
                className="w-9 h-9 rounded-lg border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/60 dark:bg-[#0e1726] text-[#101b2d] dark:text-[#efe7d8] hover:border-[#d6ad62] flex items-center justify-center"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={resetViewport}
                aria-label="Скинути масштаб карти"
                title="Скинути масштаб"
                className="w-9 h-9 rounded-lg border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/60 dark:bg-[#0e1726] text-[#101b2d] dark:text-[#efe7d8] hover:border-[#d6ad62] flex items-center justify-center"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setArchivalZoomOpen(true)}
                aria-label="Розгорнути карту на весь екран"
                title="На весь екран"
                className="w-9 h-9 rounded-lg border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/60 dark:bg-[#0e1726] text-[#101b2d] dark:text-[#efe7d8] hover:border-[#d6ad62] flex items-center justify-center"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive Real Internet Map Frame */}
          <div className="space-y-2.5">
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className={`relative rounded-2xl border border-[#d9ceb9] dark:border-[#253652] bg-[#f4ecd9] dark:bg-[#0a1322] overflow-hidden select-none min-h-[300px] sm:min-h-[420px] flex items-center justify-center ${
                zoom > 1 ? 'cursor-grab active:cursor-grabbing touch-none' : 'cursor-zoom-in'
              }`}
              onClick={() => {
                if (zoom <= 1 && !dragRef.current.moved) {
                  setArchivalZoomOpen(true);
                }
              }}
            >
              <img
                src={activeVariant.imageUrl}
                alt={activeVariant.title}
                referrerPolicy="no-referrer"
                draggable={false}
                style={{
                  transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
                  transition: dragRef.current.active ? 'none' : 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
                className="w-full max-h-[500px] object-contain mx-auto pointer-events-none"
              />

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setArchivalZoomOpen(true);
                }}
                className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#101b2d]/85 text-white text-xs font-semibold hover:bg-[#101b2d]"
              >
                <Maximize2 className="w-3.5 h-3.5 text-[#d6ad62]" />
                <span>На весь екран</span>
              </button>
            </div>

            <p className="text-xs text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
              {activeVariant.note} {zoom > 1 ? 'Перетягуйте карту мишею або пальцем, щоб розглянути написи й кордони.' : 'Натисніть «+» або на карту, щоб наблизити написи й кордони.'}
            </p>
          </div>

          {/* Linked Historical Figures (Portraits connected to this real map!) */}
          {linkedFigures.length > 0 && (
            <div className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#82632c] dark:text-[#d6ad62] flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  <span>Історичні постаті цієї карти ({linkedFigures.length}):</span>
                </p>
                <span className="text-[11px] text-[#718096] dark:text-[#98a6ba]">
                  Натисніть на портрет для довідки
                </span>
              </div>
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                {linkedFigures.map((fig) => (
                  <button
                    key={fig.id}
                    type="button"
                    onClick={() => setActiveFigureModal(fig)}
                    className="group shrink-0 w-24 text-left rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-1.5 hover:border-[#d6ad62] transition-colors"
                  >
                    <img
                      src={fig.imageUrl}
                      alt={fig.name}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-20 rounded-lg object-cover object-top"
                    />
                    <p className="mt-1.5 text-[11px] font-bold text-[#101b2d] dark:text-[#fffdf8] leading-tight line-clamp-2 group-hover:text-[#82632c] dark:group-hover:text-[#d6ad62]">
                      {fig.name}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Mandatory Legend & Source Bar */}
          <div className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/55 dark:bg-[#0e1726] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#243044] dark:text-[#e5dec9]">
              <span className="font-bold text-[#82632c] dark:text-[#d6ad62]">Легенда:</span>
              {displayMap.legend.map((item) => (
                <span key={item.label} className="inline-flex items-center gap-1.5">
                  <span
                    className={
                      item.shape === 'line'
                        ? 'inline-block w-4 h-0.5'
                        : 'inline-block w-3 h-3 rounded-sm border border-black/20'
                    }
                    style={{ backgroundColor: item.color }}
                  />
                  <span>{item.label}</span>
                </span>
              ))}
            </div>
            <p className="text-[11px] text-[#718096] dark:text-[#b4bfd0] border-t border-[#e9e1d3] dark:border-[#2a3b58] pt-2">
              Джерело: {displayMap.source}
            </p>
          </div>
        </section>

        {/* Right Deck: Inspector OR Practice OR Quiz */}
        <aside className="lg:col-span-4 rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-6 flex flex-col justify-between gap-5 vh-shadow">
          {mode === 'explore' ? (
            <>
              <div className="space-y-4">
                <p className="text-xs text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                  {currentMap.overview}
                </p>

                {selectedMarker ? (
                  <div className="rounded-2xl border border-[#d6ad62]/70 bg-[#fbf5e8] dark:bg-[#19273f] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2 text-xs text-[#82632c] dark:text-[#d6ad62] font-semibold">
                      <span className="inline-flex items-center gap-1.5">
                        <MarkerKindIcon kind={selectedMarker.kind} />
                        <span>{MARKER_LABELS[selectedMarker.kind]}</span>
                      </span>
                      <span className="font-mono-num">{selectedMarker.date}</span>
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8]">
                      {selectedMarker.title}
                    </h3>
                    <p className="text-sm text-[#243044] dark:text-[#e5dec9] leading-relaxed">
                      {selectedMarker.summary}
                    </p>
                    <div className="pt-2 border-t border-[#e9e1d3] dark:border-[#2a3b58]">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62] mb-1">
                        Для НМТ
                      </p>
                      <p className="text-xs text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                        {selectedMarker.nmtDetail}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onAskAi(
                          `Поясни для НМТ значення події на карті: «${selectedMarker.title}» (${selectedMarker.date}).`,
                          { topicTitle: currentMap.title, date: selectedMarker.date, event: selectedMarker.title },
                        )
                      }
                      className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-xs font-semibold text-[#101b2d] dark:text-[#efe7d8] hover:border-[#d6ad62] transition-colors min-h-[40px]"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#82632c] dark:text-[#d6ad62]" />
                      <span>Детальніше з ШІ-репетитором</span>
                    </button>
                  </div>
                ) : selectedTerritory ? (
                  <div className="rounded-2xl border border-[#d6ad62]/70 bg-[#fbf5e8] dark:bg-[#19273f] p-4 space-y-2.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
                      Територія на карті
                    </p>
                    <h3 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8]">
                      {selectedTerritory.name}
                    </h3>
                    <p className="text-sm text-[#243044] dark:text-[#e5dec9] leading-relaxed">
                      {selectedTerritory.description}
                    </p>
                  </div>
                ) : null}

                {/* Quick Territory + Marker Reference List */}
                {currentMap.territories.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-xs font-bold text-[#718096] dark:text-[#b4bfd0]">
                      Території періоду:
                    </p>
                    <div className="space-y-1">
                      {currentMap.territories.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setSelectedMarker(null);
                            setSelectedTerritory(t);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-colors ${
                            selectedTerritory?.id === t.id
                              ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d] font-bold'
                              : 'bg-[#f7f1e5]/50 dark:bg-[#0e1726] text-[#243044] dark:text-[#dce2eb] hover:bg-[#f1eadc] dark:hover:bg-[#192840]'
                          }`}
                        >
                          {t.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <p className="text-xs font-bold text-[#718096] dark:text-[#b4bfd0]">
                    Ключові точки цієї карти ({visibleMarkers.length}):
                  </p>
                  <div className="max-h-52 overflow-y-auto space-y-1 pr-1">
                    {visibleMarkers.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setSelectedTerritory(null);
                          setSelectedMarker(m);
                        }}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2 transition-colors ${
                          selectedMarker?.id === m.id
                            ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d] font-bold'
                            : 'bg-[#f7f1e5]/50 dark:bg-[#0e1726] text-[#243044] dark:text-[#dce2eb] hover:bg-[#f1eadc] dark:hover:bg-[#192840]'
                        }`}
                      >
                        <span className="truncate">{m.title}</span>
                        <span className="font-mono-num shrink-0 opacity-80">{m.date}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => startQuiz('current')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-sm font-bold hover:brightness-110 transition-all min-h-[44px]"
              >
                <BookOpen className="w-4 h-4" />
                <span>Перевірити знання цієї карти</span>
              </button>
            </>
          ) : mode === 'locate' ? (
            <div className="space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs font-semibold text-[#82632c] dark:text-[#d6ad62]">
                  <span>Картографічний практикум</span>
                  <span className="font-mono-num tabular-nums">
                    {locateIdx + 1} / {currentMap.locateTasks.length}
                  </span>
                </div>

                {currentLocateTask ? (
                  <div className="space-y-3">
                    <h3 className="font-display text-base sm:text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] leading-snug">
                      {currentLocateTask.prompt}
                    </h3>
                    <p className="text-xs text-[#718096] dark:text-[#b4bfd0]">
                      Збільшуйте реальну карту ліворуч, аналізуйте написи й оберіть правильну відповідь:
                    </p>

                    {completedAtlasIds.includes(currentLocateTask.id) && !locateFeedback && (
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#477b62] dark:text-[#78d2a4]">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Це завдання вже виконано вами раніше.</span>
                      </div>
                    )}

                    {currentLocateTask.options && (
                      <div className="space-y-2">
                        {currentLocateTask.options.map((opt, idx) => {
                          const isPicked = locatePickedOption === idx;
                          const isRight = idx === (currentLocateTask.correctOptionIndex ?? 0);
                          const isDone = locateFeedback?.ok;
                          return (
                            <button
                              key={opt}
                              type="button"
                              disabled={Boolean(isDone)}
                              onClick={() => handleChooseLocateOption(idx)}
                              className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors min-h-[44px] ${
                                isDone && isRight
                                  ? 'border-[#477b62] bg-[#e8f0e9] dark:bg-[#173326] text-[#1f4230] dark:text-[#98e4be] font-semibold'
                                  : isPicked && locateFeedback && !locateFeedback.ok
                                  ? 'border-[#b85c52] bg-[#f8e6e4] dark:bg-[#3a1f1d] text-[#6d2922] dark:text-[#f8bcbc]'
                                  : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] hover:border-[#d6ad62]'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {locateFeedback && (
                      <div
                        className={`rounded-xl border p-3.5 text-xs leading-relaxed space-y-1 ${
                          locateFeedback.ok
                            ? 'border-[#477b62]/60 bg-[#e8f0e9] dark:bg-[#173326] text-[#244735] dark:text-[#98e4be]'
                            : 'border-[#b85c52]/60 bg-[#f8e6e4] dark:bg-[#3a1f1d] text-[#6d2922] dark:text-[#f8bcbc]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold">
                          {locateFeedback.ok ? (
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                          ) : (
                            <XCircle className="w-4 h-4 shrink-0" />
                          )}
                          <span>{locateFeedback.ok ? 'Правильна відповідь' : 'Помилка'}</span>
                        </div>
                        <p>{locateFeedback.message}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-[#718096]">Для цієї карти завдання оновлюються.</p>
                )}
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-[#e9e1d3] dark:border-[#2a3b58]">
                <button
                  type="button"
                  onClick={() => {
                    setLocateIdx((prev) =>
                      prev + 1 < currentMap.locateTasks.length ? prev + 1 : 0,
                    );
                    setLocatePickedOption(null);
                    setLocateFeedback(null);
                  }}
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-sm font-bold hover:brightness-110 transition-all min-h-[44px]"
                >
                  Наступне завдання →
                </button>
              </div>
            </div>
          ) : (
            /* Quiz Mode */
            <div className="space-y-4 flex-1 flex flex-col justify-between">
              {quizFinished ? (
                <div className="space-y-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
                    Результат картографічного тесту
                  </p>
                  <h3 className="font-display text-2xl font-bold text-[#101b2d] dark:text-[#fffdf8] tabular-nums">
                    {allQuizItems.filter(({ q }) => quizAnswers[q.id] === q.correctIndex).length} із{' '}
                    {allQuizItems.length}
                  </h3>
                  <p className="text-sm text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                    Результат збережено у вашій статистиці підготовки та враховано в рейтингу історичних епох.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => startQuiz(quizScope)}
                      className="px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-sm font-bold min-h-[44px]"
                    >
                      Пройти ще раз
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('explore')}
                      className="px-4 py-2.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] text-sm font-semibold min-h-[44px]"
                    >
                      Повернутися до карти
                    </button>
                  </div>
                </div>
              ) : activeQuizItem ? (
                <>
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-[#82632c] dark:text-[#d6ad62]">
                      <span>
                        {quizScope === 'all' ? 'Усі карти НМТ' : 'Поточна карта'}
                      </span>
                      <span className="font-mono-num tabular-nums">
                        Питання {quizIdx + 1} / {allQuizItems.length}
                      </span>
                    </div>

                    <h3 className="font-display text-base sm:text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] leading-snug">
                      {activeQuizItem.q.prompt}
                    </h3>

                    <div className="space-y-2">
                      {activeQuizItem.q.options.map((opt, idx) => {
                        const chosen = quizSelectedOpt !== null;
                        const isPicked = quizSelectedOpt === idx;
                        const isRight = idx === activeQuizItem.q.correctIndex;
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={chosen}
                            onClick={() => handleChooseQuizOption(idx)}
                            className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-medium transition-colors min-h-[44px] ${
                              !chosen
                                ? 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] hover:border-[#d6ad62]'
                                : isRight
                                ? 'border-[#477b62] bg-[#e8f0e9] dark:bg-[#173326] text-[#1f4230] dark:text-[#98e4be] font-semibold'
                                : isPicked
                                ? 'border-[#b85c52] bg-[#f8e6e4] dark:bg-[#3a1f1d] text-[#6d2922] dark:text-[#f8bcbc]'
                                : 'border-[#e9e1d3] dark:border-[#2a3b58] opacity-60'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {quizSelectedOpt !== null && (
                      <div className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fbf5e8] dark:bg-[#19273f] p-3 text-xs text-[#243044] dark:text-[#e5dec9] leading-relaxed">
                        {activeQuizItem.q.explanation}
                      </div>
                    )}
                  </div>

                  {quizSelectedOpt !== null && (
                    <button
                      type="button"
                      onClick={handleNextQuizQuestion}
                      className="w-full px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-sm font-bold hover:brightness-110 transition-all min-h-[44px]"
                    >
                      {quizIdx + 1 < allQuizItems.length ? 'Наступне запитання →' : 'Завершити тест'}
                    </button>
                  )}
                </>
              ) : null}
            </div>
          )}
        </aside>
      </div>

      {/* Archival Map Zoom Lightbox */}
      {archivalZoomOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0b1320]/85 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeVariant.title}
          onClick={() => setArchivalZoomOpen(false)}
        >
          <div
            className="vh-modal-pop max-w-5xl w-full rounded-2xl border border-[#d6ad62]/70 bg-[#fffdf8] dark:bg-[#131f33] p-4 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
                  {activeVariant.title}
                </h2>
                <p className="text-xs text-[#718096] dark:text-[#b4bfd0] mt-0.5">
                  {activeVariant.note}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setArchivalZoomOpen(false)}
                aria-label="Закрити збільшену карту"
                className="w-9 h-9 rounded-lg border border-[#e9e1d3] dark:border-[#2a3b58] flex items-center justify-center text-[#101b2d] dark:text-[#efe7d8] hover:border-[#d6ad62] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-xl overflow-hidden border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f4ecd9]/60 dark:bg-[#0b1320] flex items-center justify-center p-2">
              <img
                src={activeVariant.imageUrl}
                alt={activeVariant.title}
                referrerPolicy="no-referrer"
                className="max-h-[70vh] w-auto max-w-full object-contain rounded-lg"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#526075] dark:text-[#b4bfd0]">
              <span>Джерело: {displayMap.source}</span>
              <strong className="text-[#82632c] dark:text-[#d6ad62]">
                {activeVariant.authenticityLabel} · {activeVariant.dateLabel}
              </strong>
            </div>
          </div>
        </div>
      )}

      {/* Linked Historical Figure Portrait Modal */}
      {activeFigureModal && (
        <div
          className="fixed inset-0 z-50 bg-[#0b1320]/85 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeFigureModal.name}
          onClick={() => setActiveFigureModal(null)}
        >
          <div
            className="vh-modal-pop max-w-xl w-full rounded-2xl border border-[#d6ad62]/70 bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
                  {activeFigureModal.topicNumbers.map((n) => `Тема ${n}`).join(', ')} · {activeFigureModal.authenticityLabel}
                </p>
                <h2 className="font-display text-xl font-bold text-[#101b2d] dark:text-[#fffdf8] mt-0.5">
                  {activeFigureModal.name}
                </h2>
                <p className="text-xs text-[#718096] dark:text-[#b4bfd0] mt-0.5">
                  {activeFigureModal.role}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveFigureModal(null)}
                aria-label="Закрити довідку про діяча"
                className="w-9 h-9 rounded-lg border border-[#e9e1d3] dark:border-[#2a3b58] flex items-center justify-center text-[#101b2d] dark:text-[#efe7d8] hover:border-[#d6ad62] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 items-start">
              <img
                src={activeFigureModal.imageUrl}
                alt={activeFigureModal.name}
                referrerPolicy="no-referrer"
                className="w-36 h-44 rounded-xl object-cover object-top border border-[#d6ad62] shrink-0 mx-auto sm:mx-0"
              />
              <div className="space-y-2.5 text-sm text-[#243044] dark:text-[#e5dec9] leading-relaxed">
                <p>{activeFigureModal.achievement}</p>
                <p className="text-xs text-[#718096] dark:text-[#b4bfd0]">
                  {activeFigureModal.authenticityNote}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    const name = activeFigureModal.name;
                    setActiveFigureModal(null);
                    onAskAi(
                      `Поясни зв’язок історичної постаті «${name}» із картою «${activeVariant.title}» для підготовки до НМТ.`,
                      { topicTitle: currentMap.title, event: name },
                    );
                  }}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-xs font-bold min-h-[38px]"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Запитати ШІ про постать і карту</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
