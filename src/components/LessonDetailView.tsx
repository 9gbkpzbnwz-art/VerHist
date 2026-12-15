import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Headphones,
  Landmark,
  Lightbulb,
  Maximize2,
  MessageSquare,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { getPortraitForFigureName, type TopicFigurePortrait } from '../data/allTopicPortraits';
import { ERAS } from '../data/eras';
import { getLessonQuestions, reshuffleQuestionOptionsDynamic } from '../data/questionBuilder';
import { getVisualMonumentsForLesson } from '../data/visualMonuments';
import { AudioLecturePlayer } from './AudioLecturePlayer';
import { QuizRunner } from './QuizRunner';
import type { AiChatContext, LessonRecord, QuizAttemptSummary, VisualMonumentCard } from '../types';

export type LessonViewMode = 'notes' | 'audio' | 'quiz';

function resolveFigurePortraits(name: string): TopicFigurePortrait[] {
  const direct = getPortraitForFigureName(name);
  if (direct) return [direct];
  if (name.includes(' та ')) {
    return name
      .split(' та ')
      .map((part) => getPortraitForFigureName(part.trim()))
      .filter((item): item is TopicFigurePortrait => Boolean(item));
  }
  return [];
}

interface LessonDetailViewProps {
  lesson: LessonRecord;
  initialMode?: LessonViewMode;
  autoPlayAudio?: boolean;
  isCompleted: boolean;
  bestScore?: { best: number; total: number };
  onBack: () => void;
  onToggleComplete: (lessonId: string, lessonTitle?: string) => void;
  onRecordAttempt: (summary: QuizAttemptSummary) => void;
  onAskAi: (prompt: string, context?: AiChatContext) => void;
}

export const LessonDetailView: React.FC<LessonDetailViewProps> = ({
  lesson,
  initialMode = 'notes',
  autoPlayAudio = false,
  isCompleted,
  bestScore,
  onBack,
  onToggleComplete,
  onRecordAttempt,
  onAskAi,
}) => {
  const [activeMode, setActiveMode] = useState<LessonViewMode>(initialMode);
  const [quizSeed, setQuizSeed] = useState(0);
  const [zoomedCard, setZoomedCard] = useState<VisualMonumentCard | null>(null);

  useEffect(() => {
    setActiveMode(initialMode);
    setZoomedCard(null);
  }, [lesson.id, initialMode]);

  const era = ERAS.find((e) => e.id === lesson.eraId);
  const visualMonuments = useMemo(() => getVisualMonumentsForLesson(lesson.id), [lesson.id]);

  const questions = useMemo(() => {
    const base = getLessonQuestions(lesson.id);
    if (quizSeed === 0) return base;
    return base.map(reshuffleQuestionOptionsDynamic);
  }, [lesson.id, quizSeed]);

  return (
    <div className="space-y-6">
      {/* Top breadcrumb & controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#f1eadc] dark:bg-[#192840] text-sm font-semibold text-[#101b2d] dark:text-[#efe7d8] hover:brightness-95 transition-all min-h-[44px] whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>← До програми</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              onAskAi(
                `Допоможи розібратися з темою «${lesson.title}»: поясни найголовніше та наведи типові пастки НМТ.`,
                { topicTitle: lesson.title, mode: 'question' },
              )
            }
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-xs font-semibold text-[#101b2d] dark:text-[#efe7d8] hover:border-[#d6ad62] transition-colors min-h-[44px] whitespace-nowrap shrink-0"
          >
            <MessageSquare className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
            <span>Запитати ШІ про тему</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleComplete(lesson.id, lesson.title)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors min-h-[44px] whitespace-nowrap shrink-0 ${
              isCompleted
                ? 'border-[#477b62]/60 bg-[#e8f0e9] dark:bg-[#173326] text-[#2e5a44] dark:text-[#86d8af]'
                : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-[#243044] dark:text-[#dce2eb] hover:border-[#d6ad62]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isCompleted ? 'Тему вивчено' : 'Позначити вивченою'}</span>
          </button>
        </div>
      </div>

      {/* Lesson Hero Header */}
      <div className="rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-8 space-y-4 vh-shadow">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#82632c] dark:text-[#d6ad62]">
          <span>
            {lesson.kind === 'topic' ? `Тема ${lesson.number}` : `Історичний огляд ${lesson.number}`}
          </span>
          <span aria-hidden="true">·</span>
          <span>{era?.shortTitle}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-num">{lesson.timeframe}</span>
          {bestScore && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#101b2d] dark:text-[#e4c783] tabular-nums">
                Кращий тест: {bestScore.best}/{bestScore.total}
              </span>
            </>
          )}
        </div>

        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#101b2d] dark:text-[#fffdf8] leading-tight max-w-4xl">
          {lesson.title}
        </h1>

        <p className="text-sm sm:text-base text-[#526075] dark:text-[#b4bfd0] max-w-3xl leading-relaxed">
          {lesson.summaryLead}
        </p>

        {/* Segmented switch: Notes vs Audio Lecture vs 24-question Test */}
        <div className="pt-2 flex items-center gap-1 p-1 rounded-xl bg-[#f4ecd9] dark:bg-[#0c1422] border border-[#e9e1d3] dark:border-[#2a3b58] w-fit max-w-full overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveMode('notes')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors min-h-[40px] whitespace-nowrap shrink-0 ${
              activeMode === 'notes'
                ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d] shadow-sm'
                : 'text-[#526075] dark:text-[#b4bfd0] hover:text-[#101b2d] dark:hover:text-white'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Конспект і матеріали</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMode('audio')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors min-h-[40px] whitespace-nowrap shrink-0 ${
              activeMode === 'audio'
                ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d] shadow-sm'
                : 'text-[#526075] dark:text-[#b4bfd0] hover:text-[#101b2d] dark:hover:text-white'
            }`}
          >
            <Headphones className="w-4 h-4" />
            <span>Аудіолекція</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMode('quiz')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors min-h-[40px] whitespace-nowrap shrink-0 ${
              activeMode === 'quiz'
                ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d] shadow-sm'
                : 'text-[#526075] dark:text-[#b4bfd0] hover:text-[#101b2d] dark:hover:text-white'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Тест (24 запитання)</span>
          </button>
        </div>
      </div>

      <div key={activeMode} className="vh-panel-open">
        {activeMode === 'quiz' ? (
          <QuizRunner
            mode="lesson"
            title={lesson.title}
            subtitle={`${lesson.kind === 'topic' ? `Тема ${lesson.number}` : `Огляд ${lesson.number}`} · 7 форматів`}
            questions={questions}
            lessonId={lesson.id}
            onComplete={onRecordAttempt}
            onRestart={() => setQuizSeed((s) => s + 1)}
            onExit={() => setActiveMode('notes')}
            onAskAi={onAskAi}
          />
        ) : activeMode === 'audio' ? (
          <AudioLecturePlayer lesson={lesson} autoPlayOnMount={autoPlayAudio} />
        ) : (
          <div className="space-y-8">
          {/* Quick Audio Lecture Callout Banner */}
          <div className="rounded-[20px] border border-[#d6ad62]/70 bg-[#fbf5e8] dark:bg-[#192840] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 vh-shadow">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d] flex items-center justify-center shrink-0">
                <Headphones className="w-5 h-5" />
              </div>
              <div className="space-y-0.5">
                <h2 className="font-display text-base sm:text-lg font-bold text-[#101b2d] dark:text-[#fffdf8]">
                  Доступна звукова лекція до цієї теми
                </h2>
                <p className="text-xs sm:text-sm text-[#526075] dark:text-[#b4bfd0]">
                  Послідовний розбір подій, дат, діячів та типових пасток НМТ із вибором голосу й швидкості.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveMode('audio');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-xs sm:text-sm font-bold hover:brightness-110 transition-all min-h-[42px] whitespace-nowrap shrink-0"
            >
              <Headphones className="w-4 h-4 shrink-0" />
              <span>Слухати лекцію</span>
            </button>
          </div>

          {/* Structured summary sections */}
          <section className="space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
              Структурований конспект
            </h2>
            <div className="grid grid-cols-1 gap-4">
              {lesson.sections.map((section, idx) => (
                <article
                  key={idx}
                  className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-6 space-y-3 vh-shadow"
                >
                  <h3 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8]">
                    0{idx + 1}. {section.title}
                  </h3>
                  <ul className="space-y-2.5 text-sm sm:text-base leading-relaxed text-[#243044] dark:text-[#e5dec9]">
                    {section.points.map((point, pIdx) => (
                      <li key={pIdx} className="flex items-start gap-2.5">
                        <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#b68a42] dark:bg-[#d6ad62] shrink-0" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                  {section.highlight && (
                    <div className="mt-3 rounded-xl border border-[#d6ad62]/60 bg-[#f4ecd9] dark:bg-[#1a2942] p-4 text-sm text-[#101b2d] dark:text-[#e4c783]">
                      {section.highlight}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>

          {/* Key Dates & Terms two-column balanced section */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            {/* Key Dates */}
            <section className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-6 flex flex-col vh-shadow">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#e9e1d3] dark:border-[#2a3b58]">
                <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#82632c] dark:text-[#d6ad62]" />
                  <span>Ключові дати</span>
                </h2>
                <span className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
                  {lesson.dates.length} подій
                </span>
              </div>

              <div className="mt-4 divide-y divide-[#e9e1d3] dark:divide-[#2a3b58] flex-1">
                {lesson.dates.map((d, idx) => (
                  <div key={idx} className="py-3 flex items-start justify-between gap-3">
                    <div className="space-y-0.5 min-w-0">
                      <p className="text-sm font-mono-num font-semibold text-[#82632c] dark:text-[#d6ad62]">
                        {d.date}
                      </p>
                      <p className="text-sm text-[#243044] dark:text-[#e5dec9] leading-snug">
                        {d.event}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onAskAi(
                          `Придумай яскраву асоціацію або мнемоніку, щоб легко запам’ятати дату: ${d.date} — ${d.event}.`,
                          { topicTitle: lesson.title, date: d.date, event: d.event, mode: 'mnemonic' },
                        )
                      }
                      title="Асоціація від ШІ"
                      className="min-h-[38px] px-2.5 rounded-lg border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fbf5e8] dark:bg-[#1a2942] text-xs font-semibold text-[#82632c] dark:text-[#d6ad62] hover:border-[#d6ad62] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Асоціація</span>
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {/* Key Terms */}
            <section className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-6 flex flex-col vh-shadow">
              <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#e9e1d3] dark:border-[#2a3b58]">
                <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-[#82632c] dark:text-[#d6ad62]" />
                  <span>Пояснення термінів</span>
                </h2>
                <span className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
                  {lesson.terms.length} понять
                </span>
              </div>

              <div className="mt-4 divide-y divide-[#e9e1d3] dark:divide-[#2a3b58] flex-1">
                {lesson.terms.map((t, idx) => (
                  <div key={idx} className="py-3 space-y-1">
                    <p className="text-sm font-bold text-[#101b2d] dark:text-[#fffdf8]">
                      {t.term}
                    </p>
                    <p className="text-sm text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                      {t.definition}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Historical Figures */}
          <section className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-6 space-y-4 vh-shadow">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#e9e1d3] dark:border-[#2a3b58]">
              <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
                <Users className="w-5 h-5 text-[#82632c] dark:text-[#d6ad62]" />
                <span>Історичні діячі</span>
              </h2>
              <span className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
                {lesson.figures.length} постатей
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {lesson.figures.map((fig, idx) => {
                const portraits = resolveFigurePortraits(fig.name);
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] p-4 bg-[#f7f1e5]/55 dark:bg-[#0e1726] flex items-start gap-3.5"
                  >
                    {portraits.length > 0 && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        {portraits.map((portrait) => (
                          <button
                            key={portrait.id}
                            type="button"
                            onClick={() =>
                              setZoomedCard({
                                id: portrait.id,
                                lessonIds: portrait.linkedLessonIds,
                                eraId: portrait.eraId,
                                kind: 'portrait',
                                title: portrait.name,
                                period: portrait.timeframe,
                                authorOrArchitect: portrait.role,
                                location: portrait.topicNumbers.map((n) => `Тема ${n}`).join(', '),
                                memoryCues: [portrait.achievement],
                                imageUrl: portrait.imageUrl,
                                authenticityLabel: portrait.authenticityLabel,
                                authenticityNote: portrait.authenticityNote,
                                sourceLabel: `Програма НМТ · ${portrait.wikiPageTitle}`,
                              })
                            }
                            title={`${portrait.name} (${portrait.authenticityLabel}) — збільшити`}
                            aria-label={`Збільшити портрет: ${portrait.name}`}
                            className="group relative w-16 h-20 sm:w-[72px] sm:h-24 rounded-lg overflow-hidden border border-[#d6ad62]/70 bg-[#101b2d]/10 focus:outline-none focus:ring-2 focus:ring-[#d6ad62] shrink-0"
                          >
                            <img
                              src={portrait.imageUrl}
                              alt={portrait.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-300"
                            />
                            <span className="absolute bottom-1 right-1 w-5 h-5 rounded bg-[#101b2d]/80 text-white flex items-center justify-center opacity-80 group-hover:opacity-100">
                              <Maximize2 className="w-3 h-3 text-[#d6ad62]" />
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    <div className="space-y-1 min-w-0 flex-1">
                      <h3 className="font-display text-base font-bold text-[#101b2d] dark:text-[#fffdf8]">
                        {fig.name}
                      </h3>
                      <p className="text-xs font-semibold text-[#82632c] dark:text-[#d6ad62]">
                        {fig.role}
                        {portraits[0] && ` · ${portraits[0].authenticityLabel}`}
                      </p>
                      <p className="text-sm text-[#243044] dark:text-[#e5dec9] leading-relaxed">
                        {fig.achievement}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Visual Memorization Gallery for NMT Monuments, Maps & Portraits */}
          {visualMonuments.length > 0 && (
            <section className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-6 space-y-4 vh-shadow">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#e9e1d3] dark:border-[#2a3b58]">
                <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
                  <Landmark className="w-5 h-5 text-[#82632c] dark:text-[#d6ad62]" />
                  <span>Візуальні пам’ятки, карти й портрети для НМТ</span>
                </h2>
                <span className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
                  {visualMonuments.length} об’єктів · натисніть для збільшення
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {visualMonuments.map((card) => (
                  <article
                    key={card.id}
                    className="rounded-2xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/45 dark:bg-[#0e1726] overflow-hidden flex flex-col justify-between"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() => setZoomedCard(card)}
                        className={`group relative w-full overflow-hidden border-b border-[#e9e1d3] dark:border-[#2a3b58] block focus:outline-none focus:ring-2 focus:ring-[#d6ad62] ${
                          card.kind === 'map'
                            ? 'bg-[#f4ecd9] dark:bg-[#0b1320] p-2'
                            : 'bg-[#0b1320]/5'
                        }`}
                        aria-label={`Збільшити: ${card.title}`}
                      >
                        <img
                          src={card.imageUrl}
                          alt={card.title}
                          referrerPolicy="no-referrer"
                          className={`w-full h-52 transition-transform duration-300 group-hover:scale-[1.03] ${
                            card.kind === 'map'
                              ? 'object-contain'
                              : card.kind === 'portrait'
                              ? 'object-cover object-top'
                              : 'object-cover'
                          }`}
                        />
                        <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#101b2d]/85 text-white text-[11px] font-semibold">
                          <Maximize2 className="w-3 h-3 text-[#d6ad62]" />
                          <span>Збільшити</span>
                        </span>
                      </button>

                      <div className="p-4 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#82632c] dark:text-[#d6ad62]">
                          <span>{card.period}</span>
                          <span>{card.authenticityLabel}</span>
                        </div>
                        <h3 className="font-display text-base font-bold text-[#101b2d] dark:text-[#fffdf8]">
                          {card.title}
                        </h3>
                        <p className="text-xs text-[#718096] dark:text-[#b4bfd0]">
                          {card.authorOrArchitect} · {card.location}
                        </p>
                        <ul className="space-y-1.5 text-xs text-[#243044] dark:text-[#e5dec9] pt-1">
                          {card.memoryCues.map((cue, idx) => (
                            <li key={idx} className="flex items-start gap-2 leading-relaxed">
                              <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#b68a42] dark:bg-[#d6ad62] shrink-0" />
                              <span>{cue}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div className="px-4 py-2.5 border-t border-[#e9e1d3] dark:border-[#2a3b58] text-[11px] text-[#718096] dark:text-[#98a6ba]">
                      {card.authenticityNote}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* NMT Advice Callout (parchment gold surface) */}
          <section className="rounded-[20px] border border-[#d6ad62] bg-[#f4ecd9] dark:bg-[#1b2b44] p-5 sm:p-6 space-y-2 vh-shadow">
            <div className="flex items-center gap-2 text-[#82632c] dark:text-[#d6ad62] font-bold text-base">
              <Lightbulb className="w-5 h-5 shrink-0" />
              <span>Порада для НМТ</span>
            </div>
            <p className="text-sm sm:text-base leading-relaxed text-[#101b2d] dark:text-[#efe7d8]">
              {lesson.nmtTip}
            </p>
          </section>

          {/* Bottom CTA to jump to the 24-question quiz */}
          <div className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 vh-shadow">
            <div>
              <h3 className="font-display text-xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
                Готові закріпити урок на практиці?
              </h3>
              <p className="text-sm text-[#718096] dark:text-[#b4bfd0]">
                Тест із 24 запитань у 7 форматах НМТ із детальним розбором після кожної відповіді.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setActiveMode('quiz');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#d6ad62] text-[#101b2d] text-sm font-bold hover:brightness-105 transition-all min-h-[44px] whitespace-nowrap shrink-0 shadow-[0_4px_12px_rgba(0,0,0,0.1)]"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Розпочати тест (24 питання)</span>
            </button>
          </div>
        </div>
      )}
      </div>

      {/* Zoom Lightbox for Lesson Visuals */}
      {zoomedCard && (
        <div
          className="fixed inset-0 z-50 bg-[#0b1320]/85 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={zoomedCard.title}
          onClick={() => setZoomedCard(null)}
        >
          <div
            className="vh-modal-pop max-w-4xl w-full rounded-2xl border border-[#d6ad62]/70 bg-[#fffdf8] dark:bg-[#131f33] p-4 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
                  {zoomedCard.period} · {zoomedCard.authenticityLabel}
                </p>
                <h2 className="font-display text-lg sm:text-xl font-bold text-[#101b2d] dark:text-[#fffdf8] mt-0.5">
                  {zoomedCard.title}
                </h2>
                <p className="text-xs text-[#718096] dark:text-[#b4bfd0] mt-0.5">
                  {zoomedCard.authorOrArchitect} · {zoomedCard.location}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setZoomedCard(null)}
                aria-label="Закрити збільшене зображення"
                className="w-9 h-9 rounded-lg border border-[#e9e1d3] dark:border-[#2a3b58] flex items-center justify-center text-[#101b2d] dark:text-[#efe7d8] hover:border-[#d6ad62] shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="rounded-xl overflow-hidden border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f4ecd9]/60 dark:bg-[#0b1320] flex items-center justify-center p-2">
              <img
                src={zoomedCard.imageUrl}
                alt={zoomedCard.title}
                referrerPolicy="no-referrer"
                className="max-h-[65vh] w-auto max-w-full object-contain rounded-lg"
              />
            </div>
            <ul className="space-y-1.5 text-xs sm:text-sm text-[#243044] dark:text-[#e5dec9]">
              {zoomedCard.memoryCues.map((cue, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#b68a42] dark:bg-[#d6ad62] shrink-0" />
                  <span>{cue}</span>
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-[#718096] dark:text-[#b4bfd0] border-t border-[#e9e1d3] dark:border-[#2a3b58] pt-2">
              {zoomedCard.authenticityNote} Джерело: {zoomedCard.sourceLabel}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
