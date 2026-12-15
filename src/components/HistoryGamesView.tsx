import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  Clock,
  Flame,
  Gamepad2,
  Heart,
  Layers,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import { ERAS } from '../data/eras';
import { ALL_LESSONS } from '../data/lessons';
import { MNEMONICS } from '../data/mnemonics';
import type { AiChatContext, GameStats } from '../types';

interface HistoryGamesViewProps {
  gameStats?: GameStats;
  onRecordGameResult: (patch: Partial<Omit<GameStats, 'gamesPlayed'>>) => void;
  onAskAi: (prompt: string, context?: AiChatContext) => void;
}

type GameModeId = 'timeline' | 'pairs' | 'blitz';
type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';

interface TimelineCard {
  id: string;
  year: number;
  dateLabel: string;
  event: string;
  eraId: number;
  hint: string;
}

interface PairCardItem {
  uid: string;
  pairId: string;
  side: 'left' | 'right';
  text: string;
  tag: string;
}

interface BlitzStatement {
  id: string;
  statement: string;
  isTrue: boolean;
  explanation: string;
  lessonTitle: string;
}

function playTone(
  enabled: boolean,
  type: 'correct' | 'wrong' | 'win',
  audioCtxRef: React.MutableRefObject<AudioContext | null>,
) {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtor();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;

    const notes =
      type === 'win'
        ? [523.25, 659.25, 783.99, 1046.5]
        : type === 'correct'
        ? [587.33, 880]
        : [260, 196];

    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type === 'wrong' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.08, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.2);
    });
  } catch {
    // Audio playback is optional
  }
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function parseExactYear(dateStr: string): number | null {
  if (/до\s*н\.?\s*е\.?/i.test(dateStr)) return null;
  if (/[–-]/.test(dateStr) && !/^\d{4}\s*р/.test(dateStr.trim())) {
    const first = dateStr.match(/\b(8\d{2}|9\d{2}|1\d{3}|20[0-2]\d)\b/);
    return first ? Number(first[1]) : null;
  }
  const match = dateStr.match(/\b(8\d{2}|9\d{2}|1\d{3}|20[0-2]\d)\b/);
  return match ? Number(match[1]) : null;
}

export const HistoryGamesView: React.FC<HistoryGamesViewProps> = ({
  gameStats,
  onRecordGameResult,
  onAskAi,
}) => {
  const [selectedGame, setSelectedGame] = useState<GameModeId>('timeline');
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [eraFilter, setEraFilter] = useState<number | 'all'>('all');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Build unified Timeline deck (unique years so chronological placement is unambiguous)
  const allTimelineCards = useMemo<TimelineCard[]>(() => {
    const byYear = new Map<number, TimelineCard>();

    for (const m of MNEMONICS) {
      const year = parseExactYear(m.date);
      if (year && !byYear.has(year)) {
        byYear.set(year, {
          id: m.id,
          year,
          dateLabel: `${year} р.`,
          event: m.event,
          eraId: m.eraId,
          hint: m.hookTitle,
        });
      }
    }

    for (const lesson of ALL_LESSONS) {
      for (const d of lesson.dates) {
        const year = parseExactYear(d.date);
        if (year && !byYear.has(year)) {
          byYear.set(year, {
            id: `${lesson.id}-${year}`,
            year,
            dateLabel: `${year} р.`,
            event: d.event,
            eraId: lesson.eraId,
            hint: lesson.title,
          });
        }
      }
    }

    return Array.from(byYear.values());
  }, []);

  // Build Figure pairs from lessons
  const allFigurePairs = useMemo(() => {
    const items: Array<{ id: string; left: string; right: string; eraId: number }> = [];
    const seen = new Set<string>();
    for (const lesson of ALL_LESSONS) {
      for (const fig of lesson.figures) {
        const name = fig.name.trim();
        if (!name || seen.has(name)) continue;
        seen.add(name);
        items.push({
          id: `fig-${lesson.id}-${name}`,
          left: name,
          right: fig.role,
          eraId: lesson.eraId,
        });
      }
    }
    return items;
  }, []);

  // Build Blitz statements from lesson myths
  const allBlitzStatements = useMemo<BlitzStatement[]>(() => {
    const items: BlitzStatement[] = [];
    for (const lesson of ALL_LESSONS) {
      lesson.myths.forEach((myth, idx) => {
        items.push({
          id: `${lesson.id}-myth-${idx}`,
          statement: myth.statement,
          isTrue: myth.isTrue,
          explanation: myth.explanation,
          lessonTitle: lesson.title,
        });
      });
    }
    return items;
  }, []);

  // ===================== 1. TIMELINE STATE =====================
  const [timelinePlaced, setTimelinePlaced] = useState<TimelineCard[]>([]);
  const [timelineDeck, setTimelineDeck] = useState<TimelineCard[]>([]);
  const [timelineCurrent, setTimelineCurrent] = useState<TimelineCard | null>(null);
  const [timelineLives, setTimelineLives] = useState(3);
  const [timelineScore, setTimelineScore] = useState(0);
  const [timelineStreak, setTimelineStreak] = useState(0);
  const [timelineBestStreakRun, setTimelineBestStreakRun] = useState(0);
  const [timelineHintShown, setTimelineHintShown] = useState(false);
  const [timelineFeedback, setTimelineFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const TIMELINE_TARGET_CARDS = 12;

  const startTimelineGame = useCallback(() => {
    const pool =
      eraFilter === 'all'
        ? allTimelineCards
        : allTimelineCards.filter((c) => c.eraId === eraFilter);
    const usable = pool.length >= 8 ? pool : allTimelineCards;
    const shuffled = shuffleArray(usable);
    const starter = shuffled[0];
    const nextCard = shuffled[1];
    const rest = shuffled.slice(2, TIMELINE_TARGET_CARDS + 1);

    setTimelinePlaced([starter]);
    setTimelineCurrent(nextCard);
    setTimelineDeck(rest);
    setTimelineLives(3);
    setTimelineScore(0);
    setTimelineStreak(0);
    setTimelineBestStreakRun(0);
    setTimelineHintShown(false);
    setTimelineFeedback(null);
    setPhase('PLAYING');
  }, [allTimelineCards, eraFilter]);

  const handlePlaceTimelineCard = (slotIndex: number) => {
    if (!timelineCurrent || phase !== 'PLAYING') return;

    const prevCard = slotIndex > 0 ? timelinePlaced[slotIndex - 1] : null;
    const nextCard =
      slotIndex < timelinePlaced.length ? timelinePlaced[slotIndex] : null;

    const afterPrev = !prevCard || timelineCurrent.year >= prevCard.year;
    const beforeNext = !nextCard || timelineCurrent.year <= nextCard.year;
    const isCorrect = afterPrev && beforeNext;

    const updatedPlaced = [...timelinePlaced, timelineCurrent].sort(
      (a, b) => a.year - b.year,
    );
    setTimelinePlaced(updatedPlaced);

    let nextLives = timelineLives;
    let nextScore = timelineScore;
    let nextStreak = timelineStreak;
    let nextBestRun = timelineBestStreakRun;

    if (isCorrect) {
      nextStreak = timelineStreak + 1;
      nextBestRun = Math.max(nextBestRun, nextStreak);
      const pts = 100 + Math.min(4, nextStreak - 1) * 35;
      nextScore = timelineScore + pts;
      setTimelineStreak(nextStreak);
      setTimelineBestStreakRun(nextBestRun);
      setTimelineScore(nextScore);
      setTimelineFeedback({
        ok: true,
        message: `Влучно! ${timelineCurrent.dateLabel} — ${timelineCurrent.event} (+${pts} б.)`,
      });
      playTone(soundEnabled, 'correct', audioCtxRef);
    } else {
      nextLives = timelineLives - 1;
      setTimelineLives(nextLives);
      setTimelineStreak(0);
      setTimelineFeedback({
        ok: false,
        message: `Точна дата: ${timelineCurrent.dateLabel} (${timelineCurrent.event}). Картку перенесено на її місце.`,
      });
      playTone(soundEnabled, 'wrong', audioCtxRef);
    }

    if (nextLives <= 0 || timelineDeck.length === 0) {
      setTimelineCurrent(null);
      setPhase('GAME_OVER');
      if (nextLives > 0) {
        playTone(soundEnabled, 'win', audioCtxRef);
      }
      onRecordGameResult({
        bestTimelineScore: nextScore,
        bestTimelineStreak: nextBestRun,
      });
      return;
    }

    setTimelineCurrent(timelineDeck[0]);
    setTimelineDeck((prev) => prev.slice(1));
    setTimelineHintShown(false);
  };

  // ===================== 2. PAIRS MEMORY STATE =====================
  const [pairsSubMode, setPairsSubMode] = useState<'dates' | 'figures'>('dates');
  const [pairsCards, setPairsCards] = useState<PairCardItem[]>([]);
  const [selectedPairCards, setSelectedPairCards] = useState<PairCardItem[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [pairsMoves, setPairsMoves] = useState(0);
  const [pairsCombo, setPairsCombo] = useState(0);
  const [pairsScore, setPairsScore] = useState(0);
  const [pairsLocked, setPairsLocked] = useState(false);

  const startPairsGame = useCallback(() => {
    const PAIR_COUNT = 6;
    let rawPairs: Array<{ id: string; left: string; right: string; tag: string }> = [];

    if (pairsSubMode === 'dates') {
      const pool =
        eraFilter === 'all'
          ? MNEMONICS
          : MNEMONICS.filter((m) => m.eraId === eraFilter);
      const source = pool.length >= PAIR_COUNT ? pool : MNEMONICS;
      rawPairs = shuffleArray(source)
        .slice(0, PAIR_COUNT)
        .map((m) => ({
          id: m.id,
          left: m.date,
          right: m.event,
          tag: 'Дата ↔ Подія',
        }));
    } else {
      const pool =
        eraFilter === 'all'
          ? allFigurePairs
          : allFigurePairs.filter((f) => f.eraId === eraFilter);
      const source = pool.length >= PAIR_COUNT ? pool : allFigurePairs;
      rawPairs = shuffleArray(source)
        .slice(0, PAIR_COUNT)
        .map((f) => ({
          id: f.id,
          left: f.left,
          right: f.right,
          tag: 'Постать ↔ Роль',
        }));
    }

    const deck: PairCardItem[] = [];
    for (const p of rawPairs) {
      deck.push({ uid: `${p.id}-L`, pairId: p.id, side: 'left', text: p.left, tag: 'Ключ' });
      deck.push({ uid: `${p.id}-R`, pairId: p.id, side: 'right', text: p.right, tag: 'Факт' });
    }

    setPairsCards(shuffleArray(deck));
    setSelectedPairCards([]);
    setMatchedPairIds([]);
    setPairsMoves(0);
    setPairsCombo(0);
    setPairsScore(0);
    setPairsLocked(false);
    setPhase('PLAYING');
  }, [allFigurePairs, eraFilter, pairsSubMode]);

  const handleSelectPairCard = (card: PairCardItem) => {
    if (pairsLocked || phase !== 'PLAYING') return;
    if (matchedPairIds.includes(card.pairId)) return;
    if (selectedPairCards.some((s) => s.uid === card.uid)) return;

    const nextSelected = [...selectedPairCards, card];
    setSelectedPairCards(nextSelected);

    if (nextSelected.length < 2) return;

    const [first, second] = nextSelected;
    setPairsMoves((m) => m + 1);
    setPairsLocked(true);

    if (first.pairId === second.pairId && first.side !== second.side) {
      const nextMatched = [...matchedPairIds, first.pairId];
      const nextCombo = pairsCombo + 1;
      const gained = 120 + (nextCombo - 1) * 40;
      const nextScore = pairsScore + gained;

      setMatchedPairIds(nextMatched);
      setPairsCombo(nextCombo);
      setPairsScore(nextScore);
      setSelectedPairCards([]);
      setPairsLocked(false);
      playTone(soundEnabled, 'correct', audioCtxRef);

      if (nextMatched.length >= 6) {
        const finalBonus = Math.max(50, 300 - pairsMoves * 15);
        const totalScore = nextScore + finalBonus;
        setPairsScore(totalScore);
        setPhase('GAME_OVER');
        playTone(soundEnabled, 'win', audioCtxRef);
        onRecordGameResult({ bestPairsScore: totalScore });
      }
    } else {
      setPairsCombo(0);
      playTone(soundEnabled, 'wrong', audioCtxRef);
      window.setTimeout(() => {
        setSelectedPairCards([]);
        setPairsLocked(false);
      }, 720);
    }
  };

  // ===================== 3. BLITZ 60S STATE =====================
  const [blitzQueue, setBlitzQueue] = useState<BlitzStatement[]>([]);
  const [blitzIdx, setBlitzIdx] = useState(0);
  const [blitzTimeLeft, setBlitzTimeLeft] = useState(60);
  const [blitzScore, setBlitzScore] = useState(0);
  const [blitzCombo, setBlitzCombo] = useState(0);
  const [blitzCorrectCount, setBlitzCorrectCount] = useState(0);
  const [blitzHistory, setBlitzHistory] = useState<
    Array<{ item: BlitzStatement; userSaidTrue: boolean; ok: boolean }>
  >([]);
  const [blitzFlash, setBlitzFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const blitzScoreRef = useRef(0);
  blitzScoreRef.current = blitzScore;

  const startBlitzGame = useCallback(() => {
    setBlitzQueue(shuffleArray(allBlitzStatements));
    setBlitzIdx(0);
    setBlitzTimeLeft(60);
    setBlitzScore(0);
    setBlitzCombo(0);
    setBlitzCorrectCount(0);
    setBlitzHistory([]);
    setBlitzFlash(null);
    setPhase('PLAYING');
  }, [allBlitzStatements]);

  useEffect(() => {
    if (selectedGame !== 'blitz' || phase !== 'PLAYING') return;
    const timer = window.setInterval(() => {
      setBlitzTimeLeft((prev) => {
        if (prev <= 1) {
          setPhase('GAME_OVER');
          playTone(soundEnabled, 'win', audioCtxRef);
          onRecordGameResult({ bestBlitzScore: blitzScoreRef.current });
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [selectedGame, phase, soundEnabled, onRecordGameResult]);

  const handleBlitzAnswer = (answerTrue: boolean) => {
    if (phase !== 'PLAYING') return;
    const item = blitzQueue[blitzIdx];
    if (!item) return;

    const ok = item.isTrue === answerTrue;
    let nextScore = blitzScore;
    if (ok) {
      const nextCombo = blitzCombo + 1;
      const pts = 80 + Math.min(4, nextCombo - 1) * 25;
      nextScore += pts;
      setBlitzCombo(nextCombo);
      setBlitzCorrectCount((c) => c + 1);
      setBlitzScore(nextScore);
      setBlitzFlash({ ok: true, text: `Правильно! +${pts} б.` });
      playTone(soundEnabled, 'correct', audioCtxRef);
    } else {
      setBlitzCombo(0);
      setBlitzFlash({
        ok: false,
        text: `${item.isTrue ? 'Це правда' : 'Це міф'}: ${item.explanation}`,
      });
      playTone(soundEnabled, 'wrong', audioCtxRef);
    }

    setBlitzHistory((prev) => [{ item, userSaidTrue: answerTrue, ok }, ...prev]);

    if (blitzIdx + 1 >= blitzQueue.length) {
      setPhase('GAME_OVER');
      playTone(soundEnabled, 'win', audioCtxRef);
      onRecordGameResult({ bestBlitzScore: nextScore });
    } else {
      setBlitzIdx((i) => i + 1);
    }
  };

  const handleSwitchGameMode = (mode: GameModeId) => {
    setSelectedGame(mode);
    setPhase('TITLE_MENU');
  };

  const startCurrentGame = () => {
    if (selectedGame === 'timeline') startTimelineGame();
    else if (selectedGame === 'pairs') startPairsGame();
    else startBlitzGame();
  };

  return (
    <div className="space-y-8">
      {/* Header & Game Mode Selector */}
      <section className="rounded-[24px] vh-hero-gradient text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 vh-shadow">
        <div className="space-y-3 max-w-2xl">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#d6ad62]">
            Навчання через гру · Зіграно ігор: {gameStats?.gamesPlayed ?? 0}
          </p>
          <h1 className="font-display text-2xl sm:text-[36px] font-bold leading-[1.15] text-white">
            Історична ігротека VerHist
          </h1>
          <p className="text-sm sm:text-[15px] text-[#d3dbe6] leading-relaxed">
            Закріплюй дати, хронологію, діячів і факти НМТ у форматі гри. Усі рекорди зберігаються у твоєму профілі та синхронізуються з акаунтом.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            aria-label={soundEnabled ? 'Вимкнути звук' : 'Увімкнути звук'}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-white/25 bg-white/10 text-white text-xs sm:text-sm font-semibold hover:bg-white/15 min-h-[44px]"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-[#d6ad62]" /> : <VolumeX className="w-4 h-4" />}
            <span>{soundEnabled ? 'Звук увімкнено' : 'Без звуку'}</span>
          </button>
        </div>
      </section>

      {/* 3 Game Mode Selector Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            id: 'timeline' as const,
            title: 'Хроно-Стрічка',
            subtitle: 'Розстав події на лінії часу без помилок',
            record: `Рекорд: ${gameStats?.bestTimelineScore ?? 0} б. (серія ${gameStats?.bestTimelineStreak ?? 0})`,
            icon: Clock,
          },
          {
            id: 'pairs' as const,
            title: 'Історичні пари',
            subtitle: 'Знайди 6 пар «Дата–Подія» або «Постать–Роль»',
            record: `Рекорд: ${gameStats?.bestPairsScore ?? 0} б.`,
            icon: Layers,
          },
          {
            id: 'blitz' as const,
            title: 'Бліц 60 секунд',
            subtitle: 'Швидкісний марафон «Правда чи Міф» на час',
            record: `Рекорд: ${gameStats?.bestBlitzScore ?? 0} б.`,
            icon: Zap,
          },
        ].map((g) => {
          const Icon = g.icon;
          const active = selectedGame === g.id;
          return (
            <button
              key={g.id}
              type="button"
              onClick={() => handleSwitchGameMode(g.id)}
              className={`text-left rounded-[20px] border p-5 flex flex-col justify-between gap-3 transition-all vh-shadow ${
                active
                  ? 'border-[#d6ad62] border-2 bg-[#fbf5e8] dark:bg-[#1b2b44]'
                  : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] hover:border-[#d6ad62]'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Icon className="w-5 h-5 text-[#82632c] dark:text-[#d6ad62]" />
                  <span className="text-xs font-semibold text-[#82632c] dark:text-[#d6ad62] tabular-nums">
                    {g.record}
                  </span>
                </div>
                <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8]">
                  {g.title}
                </h2>
                <p className="text-xs sm:text-sm text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                  {g.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Active Game Arena */}
      <section
        key={`${selectedGame}:${phase}`}
        className="vh-panel-open rounded-[24px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-8 vh-shadow space-y-6"
      >
        {phase === 'TITLE_MENU' && (
          <div className="max-w-2xl mx-auto text-center space-y-6 py-4">
            <div className="w-14 h-14 rounded-2xl bg-[#fbf5e8] dark:bg-[#1e2f4a] border border-[#d6ad62]/70 flex items-center justify-center mx-auto text-[#82632c] dark:text-[#d6ad62]">
              <Gamepad2 className="w-7 h-7" />
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
                {selectedGame === 'timeline'
                  ? 'Гра «Хроно-Стрічка»'
                  : selectedGame === 'pairs'
                  ? 'Гра «Історичні пари»'
                  : 'Гра «Бліц 60 секунд: Правда чи Міф»'}
              </h2>
              <p className="text-sm sm:text-base text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                {selectedGame === 'timeline'
                  ? 'На столі лежить перша подія з відомою датою. Щоразу тобі випадає нова історична подія — обери, до, між чи після відомих дат вона сталася. Маєш 3 життя та ціль зібрати стрічку з 12 подій!'
                  : selectedGame === 'pairs'
                  ? 'На дошці перемішано 12 карток (6 пар). Відкривай дві картки по черзі, щоб поєднати дату з подією або історичного діяча з його роллю.'
                  : 'Маєш рівно 60 секунд! Читай твердження з курсу НМТ і миттєво визначай, де історична правда, а де — міф. Серія правильних відповідей множить твій бал!'}
              </p>
            </div>

            {selectedGame === 'pairs' && (
              <div className="flex justify-center gap-2">
                {[
                  { id: 'dates' as const, label: 'Дата ↔ Подія' },
                  { id: 'figures' as const, label: 'Постать ↔ Звершення' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPairsSubMode(opt.id)}
                    className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold border transition-colors min-h-[42px] ${
                      pairsSubMode === opt.id
                        ? 'border-[#b68a42] bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                        : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0e1726] text-[#526075] dark:text-[#b4bfd0]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            {selectedGame !== 'blitz' && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#718096] dark:text-[#b4bfd0]">
                  Оберіть історичний період:
                </p>
                <div className="flex flex-wrap justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEraFilter('all')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border min-h-[38px] ${
                      eraFilter === 'all'
                        ? 'border-[#b68a42] bg-[#f3ead7] dark:bg-[#1e2f4a] text-[#101b2d] dark:text-[#d6ad62]'
                        : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0e1726] text-[#526075] dark:text-[#b4bfd0]'
                    }`}
                  >
                    Усі епохи
                  </button>
                  {ERAS.map((era) => (
                    <button
                      key={era.id}
                      type="button"
                      onClick={() => setEraFilter(era.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border min-h-[38px] ${
                        eraFilter === era.id
                          ? 'border-[#b68a42] bg-[#f3ead7] dark:bg-[#1e2f4a] text-[#101b2d] dark:text-[#d6ad62]'
                          : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0e1726] text-[#526075] dark:text-[#b4bfd0]'
                      }`}
                    >
                      {era.shortTitle}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={startCurrentGame}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-[#d6ad62] text-[#101b2d] text-base font-bold hover:brightness-105 transition-all min-h-[50px] shadow-[0_6px_18px_rgba(0,0,0,0.14)]"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Почати гру</span>
            </button>
          </div>
        )}

        {/* ==================== PLAYING: TIMELINE ==================== */}
        {phase === 'PLAYING' && selectedGame === 'timeline' && timelineCurrent && (
          <div className="space-y-6">
            {/* Unobtrusive HUD */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#e9e1d3] dark:border-[#2a3b58]">
              <div className="flex flex-wrap items-center gap-4 text-sm font-bold tabular-nums">
                <span className="inline-flex items-center gap-1.5 text-[#b85c52] dark:text-[#f29d93]">
                  <Heart className="w-4 h-4 fill-current" />
                  <span>Життя: {timelineLives}/3</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#82632c] dark:text-[#d6ad62]">
                  <Trophy className="w-4 h-4" />
                  <span>Бали: {timelineScore}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#101b2d] dark:text-[#fffdf8]">
                  <Flame className="w-4 h-4 text-[#d6ad62]" />
                  <span>Серія: ×{timelineStreak}</span>
                </span>
                <span className="text-xs text-[#718096] dark:text-[#b4bfd0]">
                  Стрічка: {timelinePlaced.length}/{TIMELINE_TARGET_CARDS}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setPhase('TITLE_MENU')}
                className="px-3 py-1.5 rounded-lg border border-[#e9e1d3] dark:border-[#2a3b58] text-xs font-semibold text-[#526075] dark:text-[#b4bfd0] min-h-[38px]"
              >
                Вийти
              </button>
            </div>

            {timelineFeedback && (
              <div
                className={`rounded-xl px-4 py-3 text-sm font-medium flex items-center gap-2 ${
                  timelineFeedback.ok
                    ? 'bg-[#e9f4ee] dark:bg-[#193329] text-[#285a43] dark:text-[#7de2b1]'
                    : 'bg-[#f8e6e4] dark:bg-[#3a1f1d] text-[#7c2f27] dark:text-[#f8bcbc]'
                }`}
              >
                {timelineFeedback.ok ? (
                  <Check className="w-4 h-4 shrink-0" />
                ) : (
                  <X className="w-4 h-4 shrink-0" />
                )}
                <span>{timelineFeedback.message}</span>
              </div>
            )}

            {/* Current Card to Place */}
            <div className="rounded-[20px] vh-hero-gradient text-white p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#d6ad62]">
                  Нова подія — постав її на правильне місце у часі
                </span>
                <button
                  type="button"
                  onClick={() => setTimelineHintShown(true)}
                  className="text-xs font-semibold text-[#e4c783] hover:underline"
                >
                  {timelineHintShown
                    ? ERAS.find((e) => e.id === timelineCurrent.eraId)?.shortTitle
                    : 'Показати підказку епохи'}
                </button>
              </div>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-snug">
                {timelineCurrent.event}
              </h3>
              {timelineHintShown && (
                <p className="text-xs text-[#d3dbe6]">
                  Асоціація / тема: {timelineCurrent.hint}
                </p>
              )}
            </div>

            {/* Chronological Slots */}
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#718096] dark:text-[#b4bfd0]">
                Натисни «Поставити сюди» у потрібному місці від найдавнішої події (згори) до найновішої (знизу):
              </p>

              <div className="space-y-2">
                {timelinePlaced.map((card, idx) => {
                  const prevCard = idx > 0 ? timelinePlaced[idx - 1] : null;
                  return (
                    <React.Fragment key={card.id}>
                      <button
                        type="button"
                        onClick={() => handlePlaceTimelineCard(idx)}
                        className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-dashed border-[#b68a42] bg-[#fbf5e8]/60 dark:bg-[#192840]/60 text-xs sm:text-sm font-bold text-[#82632c] dark:text-[#d6ad62] hover:bg-[#d6ad62] hover:text-[#101b2d] transition-colors flex items-center justify-center gap-2"
                      >
                        <span>
                          {idx === 0
                            ? `↑ Поставити ДО ${card.dateLabel}`
                            : `↕ Поставити МІЖ ${prevCard?.dateLabel} та ${card.dateLabel}`}
                        </span>
                      </button>

                      <div className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0e1726] px-4 py-3 flex items-center justify-between gap-3">
                        <span className="font-display text-sm sm:text-base font-bold text-[#101b2d] dark:text-[#fffdf8]">
                          {card.event}
                        </span>
                        <span className="font-mono-num text-sm font-bold text-[#82632c] dark:text-[#d6ad62] whitespace-nowrap shrink-0 tabular-nums">
                          {card.dateLabel}
                        </span>
                      </div>
                    </React.Fragment>
                  );
                })}

                <button
                  type="button"
                  onClick={() => handlePlaceTimelineCard(timelinePlaced.length)}
                  className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-dashed border-[#b68a42] bg-[#fbf5e8]/60 dark:bg-[#192840]/60 text-xs sm:text-sm font-bold text-[#82632c] dark:text-[#d6ad62] hover:bg-[#d6ad62] hover:text-[#101b2d] transition-colors flex items-center justify-center gap-2"
                >
                  <span>
                    ↓ Поставити ПІСЛЯ {timelinePlaced[timelinePlaced.length - 1]?.dateLabel}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== PLAYING: PAIRS ==================== */}
        {phase === 'PLAYING' && selectedGame === 'pairs' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#e9e1d3] dark:border-[#2a3b58]">
              <div className="flex flex-wrap items-center gap-4 text-sm font-bold tabular-nums">
                <span className="text-[#82632c] dark:text-[#d6ad62]">
                  Знайдено пар: {matchedPairIds.length}/6
                </span>
                <span className="text-[#101b2d] dark:text-[#fffdf8]">
                  Ходи: {pairsMoves}
                </span>
                <span className="text-[#477b62] dark:text-[#6fd1a2]">
                  Бали: {pairsScore}
                </span>
                {pairsCombo > 1 && (
                  <span className="text-[#b68a42]">Комбо ×{pairsCombo}</span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setPhase('TITLE_MENU')}
                className="px-3 py-1.5 rounded-lg border border-[#e9e1d3] dark:border-[#2a3b58] text-xs font-semibold text-[#526075] dark:text-[#b4bfd0] min-h-[38px]"
              >
                Вийти
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {pairsCards.map((card) => {
                const isMatched = matchedPairIds.includes(card.pairId);
                const isSelected = selectedPairCards.some((s) => s.uid === card.uid);
                const isMismatch =
                  selectedPairCards.length === 2 &&
                  isSelected &&
                  selectedPairCards[0].pairId !== selectedPairCards[1].pairId;

                return (
                  <button
                    key={card.uid}
                    type="button"
                    disabled={isMatched}
                    onClick={() => handleSelectPairCard(card)}
                    className={`min-h-[106px] sm:min-h-[120px] rounded-2xl border p-3.5 text-left flex flex-col justify-between gap-2 transition-all duration-150 ${
                      isMatched
                        ? 'border-[#477b62] bg-[#e9f4ee] dark:bg-[#193329] text-[#285a43] dark:text-[#7de2b1] opacity-80'
                        : isMismatch
                        ? 'border-[#b85c52] bg-[#f8e6e4] dark:bg-[#3a1f1d] text-[#6d2922] dark:text-[#f8bcbc]'
                        : isSelected
                        ? 'border-[#d6ad62] border-2 bg-[#101b2d] text-white scale-[1.02]'
                        : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0e1726] text-[#101b2d] dark:text-[#efe7d8] hover:border-[#d6ad62]'
                    }`}
                  >
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        isSelected
                          ? 'text-[#d6ad62]'
                          : isMatched
                          ? 'text-[#477b62] dark:text-[#7de2b1]'
                          : 'text-[#82632c] dark:text-[#d6ad62]'
                      }`}
                    >
                      {card.side === 'left'
                        ? pairsSubMode === 'dates'
                          ? 'Дата'
                          : 'Постать'
                        : pairsSubMode === 'dates'
                        ? 'Подія'
                        : 'Роль'}
                    </span>
                    <span
                      className={`leading-snug ${
                        card.side === 'left'
                          ? 'font-display text-base sm:text-lg font-bold'
                          : 'text-xs sm:text-[13px] font-medium'
                      }`}
                    >
                      {card.text}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ==================== PLAYING: BLITZ 60S ==================== */}
        {phase === 'PLAYING' && selectedGame === 'blitz' && blitzQueue[blitzIdx] && (
          <div className="space-y-6 max-w-3xl mx-auto">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#e9e1d3] dark:border-[#2a3b58]">
              <div className="flex flex-wrap items-center gap-4 text-sm font-bold tabular-nums">
                <span
                  className={`inline-flex items-center gap-1.5 ${
                    blitzTimeLeft <= 10
                      ? 'text-[#b85c52] dark:text-[#f29d93]'
                      : 'text-[#101b2d] dark:text-[#fffdf8]'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  <span>Час: {blitzTimeLeft} с</span>
                </span>
                <span className="text-[#82632c] dark:text-[#d6ad62]">
                  Бали: {blitzScore}
                </span>
                <span className="text-[#477b62] dark:text-[#6fd1a2]">
                  Комбо: ×{blitzCombo}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setPhase('TITLE_MENU')}
                className="px-3 py-1.5 rounded-lg border border-[#e9e1d3] dark:border-[#2a3b58] text-xs font-semibold text-[#526075] dark:text-[#b4bfd0] min-h-[38px]"
              >
                Зупинити
              </button>
            </div>

            {blitzFlash && (
              <div
                className={`rounded-xl px-4 py-2.5 text-xs sm:text-sm font-medium ${
                  blitzFlash.ok
                    ? 'bg-[#e9f4ee] dark:bg-[#193329] text-[#285a43] dark:text-[#7de2b1]'
                    : 'bg-[#f8e6e4] dark:bg-[#3a1f1d] text-[#7c2f27] dark:text-[#f8bcbc]'
                }`}
              >
                {blitzFlash.text}
              </div>
            )}

            <div className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fbf5e8] dark:bg-[#192840] p-6 sm:p-8 space-y-3 text-center">
              <p className="text-xs font-bold text-[#82632c] dark:text-[#d6ad62]">
                {blitzQueue[blitzIdx].lessonTitle}
              </p>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#101b2d] dark:text-[#fffdf8] leading-snug">
                «{blitzQueue[blitzIdx].statement}»
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <button
                type="button"
                onClick={() => handleBlitzAnswer(true)}
                className="min-h-[58px] px-5 py-3 rounded-xl bg-[#477b62] text-white text-base font-bold hover:brightness-110 transition-all inline-flex items-center justify-center gap-2"
              >
                <Check className="w-5 h-5" />
                <span>Правда (факт)</span>
              </button>
              <button
                type="button"
                onClick={() => handleBlitzAnswer(false)}
                className="min-h-[58px] px-5 py-3 rounded-xl bg-[#b85c52] text-white text-base font-bold hover:brightness-110 transition-all inline-flex items-center justify-center gap-2"
              >
                <X className="w-5 h-5" />
                <span>Міф (помилка)</span>
              </button>
            </div>
          </div>
        )}

        {/* ==================== GAME OVER SUMMARY ==================== */}
        {phase === 'GAME_OVER' && (
          <div className="space-y-6 max-w-3xl mx-auto">
            <div className="text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-[#fbf5e8] dark:bg-[#1e2f4a] border border-[#d6ad62] flex items-center justify-center mx-auto text-[#82632c] dark:text-[#d6ad62]">
                <Award className="w-7 h-7" />
              </div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#82632c] dark:text-[#d6ad62]">
                Раунд завершено
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
                {selectedGame === 'timeline'
                  ? timelineLives > 0
                    ? 'Перемога! Ти зібрав/ла всю хроно-стрічку'
                    : 'Гру завершено — чудовий тренінг дат'
                  : selectedGame === 'pairs'
                  ? 'Усі 6 пар знайдено!'
                  : `Бліц завершено: ${blitzCorrectCount} правильних`}
              </h2>
              <p className="font-display text-3xl font-bold text-[#82632c] dark:text-[#d6ad62] tabular-nums">
                {selectedGame === 'timeline'
                  ? `${timelineScore} балів · макс. серія ${timelineBestStreakRun}`
                  : selectedGame === 'pairs'
                  ? `${pairsScore} балів · ${pairsMoves} ходів`
                  : `${blitzScore} балів`}
              </p>
            </div>

            {selectedGame === 'timeline' && timelinePlaced.length > 0 && (
              <div className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/60 dark:bg-[#0e1726] p-4 space-y-2">
                <h3 className="text-sm font-bold text-[#101b2d] dark:text-[#fffdf8]">
                  Підсумкова лінія часу ({timelinePlaced.length} подій):
                </h3>
                <div className="divide-y divide-[#e9e1d3] dark:divide-[#2a3b58] max-h-64 overflow-y-auto">
                  {timelinePlaced.map((c) => (
                    <div
                      key={c.id}
                      className="py-2 flex items-center justify-between gap-3 text-xs sm:text-sm"
                    >
                      <span className="text-[#243044] dark:text-[#e5dec9]">{c.event}</span>
                      <span className="font-mono-num font-bold text-[#82632c] dark:text-[#d6ad62] shrink-0 tabular-nums">
                        {c.dateLabel}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedGame === 'blitz' && blitzHistory.length > 0 && (
              <div className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/60 dark:bg-[#0e1726] p-4 space-y-2 max-h-72 overflow-y-auto">
                <h3 className="text-sm font-bold text-[#101b2d] dark:text-[#fffdf8]">
                  Розбір тверджень бліцу:
                </h3>
                {blitzHistory.map((entry) => (
                  <div
                    key={entry.item.id}
                    className="py-2 border-b last:border-b-0 border-[#e9e1d3] dark:border-[#2a3b58] text-xs space-y-1"
                  >
                    <p
                      className={`font-semibold ${
                        entry.ok
                          ? 'text-[#477b62] dark:text-[#7de2b1]'
                          : 'text-[#b85c52] dark:text-[#f29d93]'
                      }`}
                    >
                      {entry.ok ? '✓ Правильно' : '✕ Помилка'} · «{entry.item.statement}»
                    </p>
                    <p className="text-[#526075] dark:text-[#b4bfd0]">
                      {entry.item.explanation}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={startCurrentGame}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-sm font-bold hover:brightness-110 transition-all min-h-[46px]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Зіграти ще раз</span>
              </button>
              <button
                type="button"
                onClick={() => setPhase('TITLE_MENU')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f1eadc] dark:bg-[#1e2f4a] text-sm font-semibold text-[#101b2d] dark:text-[#efe7d8] min-h-[46px]"
              >
                <span>Налаштування гри</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onAskAi(
                    'Дай мені 3 цікаві асоціації для дат НМТ з тих подій, які найважче тримати в пам’яті під час хронологічної гри.',
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-[#d6ad62] text-[#82632c] dark:text-[#d6ad62] text-sm font-semibold hover:bg-[#fbf5e8] dark:hover:bg-[#192840] min-h-[46px]"
              >
                <Sparkles className="w-4 h-4" />
                <span>Підказка від ШІ</span>
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
