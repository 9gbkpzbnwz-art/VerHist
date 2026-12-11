import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  HeartHandshake,
  MessageSquare,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wind,
} from 'lucide-react';
import { BURNOUT_TIPS, MOOD_CHECK_INS, SUPPORT_QUOTES } from '../data/support';
import type { AiChatContext, SupportMoodCategory } from '../types';

interface SupportViewProps {
  favoriteQuoteIds: string[];
  latestMoodId?: string;
  onToggleFavoriteQuote: (quoteId: string) => void;
  onSelectMood: (moodId: string) => void;
  onOpenMnemonics: () => void;
  onOpenCurriculum: () => void;
  onAskAi: (prompt: string, context?: AiChatContext) => void;
}

const QUOTE_CATEGORIES: Array<{ id: SupportMoodCategory | 'saved'; label: string }> = [
  { id: 'all', label: 'Усі цитати' },
  { id: 'tired', label: 'Від втоми' },
  { id: 'anxiety', label: 'Від тривоги' },
  { id: 'doubt', label: 'Коли є сумніви' },
  { id: 'confidence', label: 'Для впевненості' },
  { id: 'saved', label: 'Збережені' },
];

export const SupportView: React.FC<SupportViewProps> = ({
  favoriteQuoteIds,
  latestMoodId,
  onToggleFavoriteQuote,
  onSelectMood,
  onOpenMnemonics,
  onOpenCurriculum,
  onAskAi,
}) => {
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [categoryFilter, setCategoryFilter] = useState<SupportMoodCategory | 'saved'>('all');
  const [selectedMoodId, setSelectedMoodId] = useState<string>(
    latestMoodId ?? MOOD_CHECK_INS[0].id,
  );

  // Interactive 4-4-6 Breathing Timer (total cycle = 14 seconds)
  const [breathingActive, setBreathingActive] = useState(false);
  const [breathingSecondsLeft, setBreathingSecondsLeft] = useState(60);

  useEffect(() => {
    if (!breathingActive) return;
    const interval = window.setInterval(() => {
      setBreathingSecondsLeft((prev) => {
        if (prev <= 1) {
          setBreathingActive(false);
          return 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [breathingActive]);

  const elapsed = 60 - breathingSecondsLeft;
  const cyclePos = elapsed % 14;
  const breathPhase =
    !breathingActive
      ? { label: 'Готовий/а до паузи', countdown: 4, scale: 'scale-95', hint: 'Натисни «Почати», щоб заспокоїти пульс і думки.' }
      : cyclePos < 4
      ? { label: 'Спокійний вдих', countdown: 4 - cyclePos, scale: 'scale-110', hint: 'Повільно вдихай носом...' }
      : cyclePos < 8
      ? { label: 'М’яка затримка', countdown: 8 - cyclePos, scale: 'scale-110', hint: 'Утримай повітря без напруги...' }
      : { label: 'Довгий видих', countdown: 14 - cyclePos, scale: 'scale-90', hint: 'Повільно видихай і опусти плечі...' };

  const featuredQuote = SUPPORT_QUOTES[featuredIndex % SUPPORT_QUOTES.length];
  const isFeaturedSaved = favoriteQuoteIds.includes(featuredQuote.id);

  const filteredQuotes = useMemo(() => {
    if (categoryFilter === 'all') return SUPPORT_QUOTES;
    if (categoryFilter === 'saved') {
      return SUPPORT_QUOTES.filter((q) => favoriteQuoteIds.includes(q.id));
    }
    return SUPPORT_QUOTES.filter((q) => q.category === categoryFilter);
  }, [categoryFilter, favoriteQuoteIds]);

  const activeMood =
    MOOD_CHECK_INS.find((m) => m.id === selectedMoodId) ?? MOOD_CHECK_INS[0];

  const handleNextQuote = () => {
    setFeaturedIndex((prev) => {
      if (SUPPORT_QUOTES.length <= 1) return 0;
      return (prev + 1) % SUPPORT_QUOTES.length;
    });
  };

  const handleMoodClick = (moodId: string) => {
    setSelectedMoodId(moodId);
    onSelectMood(moodId);
  };

  const handleMoodAction = () => {
    if (activeMood.recommendedTarget === 'lesson') {
      onOpenCurriculum();
    } else if (activeMood.recommendedTarget === 'mnemonics') {
      onOpenMnemonics();
    } else if (activeMood.recommendedTarget === 'breathing') {
      setBreathingSecondsLeft(60);
      setBreathingActive(true);
      document.getElementById('breathing-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      onAskAi(
        'Я дуже переживаю і відчуваю, що не встигаю все вивчити до НМТ з історії України. Допоможи скласти спокійний, реалістичний план на сьогодні без стресу.',
      );
    }
  };

  return (
    <div className="space-y-8">
      {/* Aristocratic Hero + Featured Quote */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 vh-hero-gradient text-white rounded-[24px] p-6 sm:p-8 flex flex-col justify-between gap-6 vh-shadow">
          <div className="space-y-3">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#d6ad62]">
              Твій емоційний ресурс · Антивигорання
            </p>
            <h1 className="font-display text-2xl sm:text-[36px] font-bold leading-[1.15] text-white">
              Психологічна підтримка на шляху до НМТ
            </h1>
            <p className="text-sm sm:text-[15px] text-[#d3dbe6] max-w-xl leading-relaxed">
              Підготовка до вступу — це марафон, а не спринт. Тут зібрані мотивуючі слова, перевірені техніки від емоційного вигорання та швидка дихальна пауза, коли хвилювання заважає зосередитись.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() =>
                onAskAi(
                  'Підтримай мене зараз: відчуваю втому або хвилювання перед НМТ з історії. Дай коротку теплу пораду і 1 посильний крок.',
                )
              }
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#d6ad62] text-[#101b2d] text-sm font-bold hover:brightness-105 transition-all min-h-[44px]"
            >
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span>Поговорити з ШІ-підтримкою</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setBreathingSecondsLeft(60);
                setBreathingActive(true);
                document.getElementById('breathing-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-white/25 bg-white/10 text-white text-sm font-semibold hover:bg-white/15 transition-colors min-h-[44px]"
            >
              <Wind className="w-4 h-4 shrink-0" />
              <span>Дихання 60 секунд</span>
            </button>
          </div>
        </div>

        {/* Featured Motivational Quote Card */}
        <div className="lg:col-span-5 rounded-[24px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 flex flex-col justify-between gap-5 vh-shadow">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#82632c] dark:text-[#d6ad62]">
                Цитата підтримки
              </span>
              <button
                type="button"
                onClick={() => onToggleFavoriteQuote(featuredQuote.id)}
                aria-label={isFeaturedSaved ? 'Вилучити зі збережених' : 'Зберегти цитату'}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors min-h-[36px] ${
                  isFeaturedSaved
                    ? 'bg-[#fbf5e8] dark:bg-[#1e2f4a] text-[#82632c] dark:text-[#d6ad62]'
                    : 'text-[#718096] dark:text-[#b4bfd0] hover:text-[#101b2d] dark:hover:text-white'
                }`}
              >
                <Bookmark className={`w-3.5 h-3.5 ${isFeaturedSaved ? 'fill-current' : ''}`} />
                <span>{isFeaturedSaved ? 'Збережено' : 'Зберегти'}</span>
              </button>
            </div>

            <blockquote className="font-display text-xl sm:text-[22px] font-bold text-[#101b2d] dark:text-[#fffdf8] leading-snug">
              «{featuredQuote.text}»
            </blockquote>
            <p className="text-xs font-semibold text-[#82632c] dark:text-[#d6ad62]">
              — {featuredQuote.author} · {featuredQuote.role}
            </p>
            <p className="text-sm text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
              {featuredQuote.reflection}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[#e9e1d3] dark:border-[#2a3b58]">
            <button
              type="button"
              onClick={handleNextQuote}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-sm font-bold hover:brightness-110 transition-all min-h-[44px]"
            >
              <RefreshCw className="w-4 h-4 shrink-0" />
              <span>Наступна цитата</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onAskAi(
                  `Підтримай мене на основі цієї думки (${featuredQuote.author}: «${featuredQuote.text}») у контексті підготовки до НМТ.`,
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#f1eadc] dark:bg-[#1e2f4a] text-[#101b2d] dark:text-[#efe7d8] text-sm font-semibold hover:brightness-95 transition-all min-h-[44px]"
            >
              <Sparkles className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
              <span>Розгорнути з ШІ</span>
            </button>
          </div>
        </div>
      </section>

      {/* Emotional Check-in + Breathing Timer */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Interactive Mood Check-in */}
        <div className="lg:col-span-7 rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 space-y-5 vh-shadow">
          <div className="space-y-1">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#82632c] dark:text-[#d6ad62]">
              Швидкий чек-ін стану
            </p>
            <h2 className="font-display text-2xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
              Як ти почуваєшся сьогодні?
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {MOOD_CHECK_INS.map((mood) => {
              const isSelected = activeMood.id === mood.id;
              return (
                <button
                  key={mood.id}
                  type="button"
                  onClick={() => handleMoodClick(mood.id)}
                  className={`text-left px-4 py-3 rounded-xl border text-sm font-semibold transition-all min-h-[48px] ${
                    isSelected
                      ? 'border-[#b68a42] bg-[#fbf5e8] dark:bg-[#1e2f4a] text-[#101b2d] dark:text-[#d6ad62]'
                      : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0e1726] text-[#526075] dark:text-[#b4bfd0] hover:border-[#d6ad62]'
                  }`}
                >
                  {mood.label}
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-[#e9e1d3] dark:border-[#2a3b58] space-y-3">
            <h3 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8]">
              {activeMood.headline}
            </h3>
            <p className="text-sm text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
              {activeMood.guidance}
            </p>
            <button
              type="button"
              onClick={handleMoodAction}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-sm font-bold hover:brightness-110 transition-all min-h-[44px]"
            >
              <HeartHandshake className="w-4 h-4 shrink-0" />
              <span>{activeMood.recommendedActionLabel}</span>
            </button>
          </div>
        </div>

        {/* Interactive 4-4-6 Breathing Anchor */}
        <div
          id="breathing-card"
          className="lg:col-span-5 rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fbf5e8] dark:bg-[#192840] p-6 flex flex-col justify-between gap-5 vh-shadow"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#82632c] dark:text-[#d6ad62]">
                Антистрес за 1 хвилину
              </p>
              <h2 className="font-display text-xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
                Техніка дихання 4–4–6
              </h2>
            </div>
            <span className="font-mono-num text-sm font-bold text-[#82632c] dark:text-[#d6ad62] tabular-nums">
              {breathingSecondsLeft} с
            </span>
          </div>

          <div className="flex flex-col items-center justify-center py-3 text-center space-y-3">
            <div
              className={`w-28 h-28 rounded-full border-2 border-[#d6ad62] bg-[#101b2d] dark:bg-[#0e1726] text-white flex flex-col items-center justify-center shadow-lg transition-transform duration-1000 ease-out ${breathPhase.scale}`}
            >
              <span className="font-display text-2xl font-bold text-[#d6ad62] tabular-nums">
                {breathingActive ? breathPhase.countdown : '4·4·6'}
              </span>
              <span className="text-[11px] text-[#dce2eb] px-2 leading-tight">
                {breathPhase.label}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-[#526075] dark:text-[#b4bfd0] max-w-xs">
              {breathPhase.hint}
            </p>
          </div>

          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (breathingActive) {
                  setBreathingActive(false);
                } else {
                  if (breathingSecondsLeft <= 0) setBreathingSecondsLeft(60);
                  setBreathingActive(true);
                }
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-sm font-bold hover:brightness-110 transition-all min-h-[44px]"
            >
              {breathingActive ? (
                <>
                  <Pause className="w-4 h-4" />
                  <span>Пауза</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>Почати хвилину спокою</span>
                </>
              )}
            </button>
            {breathingSecondsLeft < 60 && (
              <button
                type="button"
                onClick={() => {
                  setBreathingActive(false);
                  setBreathingSecondsLeft(60);
                }}
                className="px-3.5 py-2.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-xs font-semibold text-[#101b2d] dark:text-[#efe7d8] min-h-[44px]"
              >
                Скинути
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Anti-Burnout Practical Principles */}
      <section className="space-y-4">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#82632c] dark:text-[#d6ad62]">
            Бережи сили до самого іспиту
          </p>
          <h2 className="font-display text-2xl sm:text-[27px] font-bold text-[#101b2d] dark:text-[#fffdf8]">
            Як не вигоріти на шляху до НМТ
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {BURNOUT_TIPS.map((tip, index) => (
            <article
              key={tip.id}
              className="rounded-[18px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 flex flex-col justify-between gap-4 vh-shadow"
            >
              <div className="space-y-2">
                <span className="text-xs font-bold text-[#82632c] dark:text-[#d6ad62] tabular-nums">
                  Правило {index + 1}
                </span>
                <h3 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] leading-snug">
                  {tip.title}
                </h3>
                <p className="text-sm text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                  {tip.summary}
                </p>
              </div>
              <div className="pt-3 border-t border-[#e9e1d3] dark:border-[#2a3b58] flex items-start gap-2 text-xs text-[#243044] dark:text-[#e5dec9]">
                <ShieldCheck className="w-4 h-4 text-[#477b62] dark:text-[#6fd1a2] shrink-0 mt-0.5" />
                <span>{tip.action}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Motivational Quotes Archive */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#82632c] dark:text-[#d6ad62]">
              Слова, що тримають у фокусі
            </p>
            <h2 className="font-display text-2xl sm:text-[27px] font-bold text-[#101b2d] dark:text-[#fffdf8]">
              Бібліотека мотивуючих цитат ({filteredQuotes.length})
            </h2>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {QUOTE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCategoryFilter(cat.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                  categoryFilter === cat.id
                    ? 'border-[#b68a42] bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                    : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-[#526075] dark:text-[#b4bfd0] hover:border-[#d6ad62]'
                }`}
              >
                {cat.label}
                {cat.id === 'saved' ? ` (${favoriteQuoteIds.length})` : ''}
              </button>
            ))}
          </div>
        </div>

        {filteredQuotes.length === 0 ? (
          <div className="rounded-[18px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-8 text-center space-y-2 vh-shadow">
            <p className="text-base font-semibold text-[#101b2d] dark:text-[#fffdf8]">
              У збережених поки немає цитат
            </p>
            <p className="text-sm text-[#718096] dark:text-[#b4bfd0]">
              Натисніть значок закладки на будь-якій цитаті, щоб вона завжди була під рукою та синхронізувалася з вашим акаунтом.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredQuotes.map((quote) => {
              const saved = favoriteQuoteIds.includes(quote.id);
              return (
                <article
                  key={quote.id}
                  className="rounded-[18px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 flex flex-col justify-between gap-4 vh-shadow"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <span className="text-xs font-semibold text-[#82632c] dark:text-[#d6ad62]">
                        {quote.author} · {quote.role}
                      </span>
                      <button
                        type="button"
                        onClick={() => onToggleFavoriteQuote(quote.id)}
                        aria-label={saved ? 'Вилучити цитату' : 'Зберегти цитату'}
                        className={`p-2 rounded-lg transition-colors min-w-[38px] min-h-[38px] inline-flex items-center justify-center shrink-0 ${
                          saved
                            ? 'bg-[#fbf5e8] dark:bg-[#1e2f4a] text-[#82632c] dark:text-[#d6ad62]'
                            : 'text-[#718096] dark:text-[#b4bfd0] hover:text-[#101b2d] dark:hover:text-white'
                        }`}
                      >
                        <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                    <blockquote className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] leading-snug">
                      «{quote.text}»
                    </blockquote>
                    <p className="text-sm text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                      {quote.reflection}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
