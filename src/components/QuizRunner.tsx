import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  MessageSquare,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { calculateNmtScore } from '../data/questionBuilder';
import { ERAS } from '../data/eras';
import type { AiChatContext, QuizAttemptSummary, QuizQuestion } from '../types';

const LETTERS = ['А', 'Б', 'В', 'Г'] as const;

interface QuizRunnerProps {
  mode: 'lesson' | 'diagnostic' | 'nmt';
  title: string;
  subtitle?: string;
  questions: QuizQuestion[];
  lessonId?: string;
  enableTimerSeconds?: number;
  onComplete: (summary: QuizAttemptSummary) => void;
  onRestart: () => void;
  onExit?: () => void;
  onAskAi?: (prompt: string, context?: AiChatContext) => void;
}

export const QuizRunner: React.FC<QuizRunnerProps> = ({
  mode,
  title,
  subtitle,
  questions,
  lessonId,
  enableTimerSeconds,
  onComplete,
  onRestart,
  onExit,
  onAskAi,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [finished, setFinished] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(enableTimerSeconds ?? 0);
  const [reviewFilter, setReviewFilter] = useState<'all' | 'mistakes'>('all');

  useEffect(() => {
    setCurrentIndex(0);
    setAnswers({});
    setFinished(false);
    setSecondsLeft(enableTimerSeconds ?? 0);
    setReviewFilter('all');
  }, [questions, enableTimerSeconds]);

  useEffect(() => {
    if (!enableTimerSeconds || finished) return;
    if (secondsLeft <= 0) {
      setFinished(true);
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [enableTimerSeconds, finished, secondsLeft]);

  const currentQuestion = questions[currentIndex];
  const selectedOption = currentQuestion ? answers[currentQuestion.id] : undefined;
  const isAnswered = selectedOption !== undefined;

  const answeredCount = Object.keys(answers).length;

  const summaryStats = useMemo(() => {
    let correct = 0;
    const eraBreakdown: Record<number, { correct: number; total: number }> = {};
    for (const q of questions) {
      if (!eraBreakdown[q.eraId]) {
        eraBreakdown[q.eraId] = { correct: 0, total: 0 };
      }
      eraBreakdown[q.eraId].total += 1;
      if (answers[q.id] === q.correctIndex) {
        correct += 1;
        eraBreakdown[q.eraId].correct += 1;
      }
    }
    const nmtScaleScore =
      mode === 'nmt' ? calculateNmtScore(correct, questions.length) : undefined;
    return { correct, eraBreakdown, nmtScaleScore };
  }, [questions, answers, mode]);

  const handleSelectOption = (optIndex: number) => {
    if (!currentQuestion || finished) return;
    if (answers[currentQuestion.id] !== undefined) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: optIndex }));
  };

  const handleFinish = () => {
    setFinished(true);
    onComplete({
      id: `${mode}-${Date.now()}`,
      mode,
      lessonId,
      title,
      score: summaryStats.correct,
      total: questions.length,
      nmtScaleScore: summaryStats.nmtScaleScore,
      completedAt: new Date().toISOString(),
      eraBreakdown: summaryStats.eraBreakdown,
    });
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (questions.length === 0) {
    return (
      <div className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-8 text-center vh-shadow">
        <p className="text-[#718096] dark:text-[#b4bfd0]">Запитання для цього модуля готуються.</p>
      </div>
    );
  }

  if (finished) {
    const percent = Math.round((summaryStats.correct / questions.length) * 100);
    const reviewItems =
      reviewFilter === 'mistakes'
        ? questions.filter((q) => answers[q.id] !== q.correctIndex)
        : questions;

    return (
      <div className="space-y-6">
        <div className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-8 vh-shadow">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
                {mode === 'nmt'
                  ? 'Пробний НМТ завершено'
                  : mode === 'diagnostic'
                  ? 'Діагностику знань завершено'
                  : 'Тестування завершено'}
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
                {title}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onRestart}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#d6ad62] text-[#101b2d] text-sm font-bold hover:brightness-105 transition-all whitespace-nowrap shrink-0 min-h-[44px]"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>
                  {mode === 'diagnostic'
                    ? 'Новий набір запитань'
                    : mode === 'nmt'
                    ? 'Пройти новий пробний НМТ'
                    : 'Пройти ще раз'}
                </span>
              </button>
              {onExit && (
                <button
                  type="button"
                  onClick={onExit}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#f1eadc] dark:bg-[#1e2f4a] text-[#101b2d] dark:text-[#efe7d8] text-sm font-semibold hover:brightness-95 transition-all whitespace-nowrap shrink-0 min-h-[44px]"
                >
                  Повернутися
                </button>
              )}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-[#e9e1d3] dark:border-[#2a3b58]">
            <div>
              <p className="text-xs text-[#718096] dark:text-[#b4bfd0]">Правильних відповідей</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#101b2d] dark:text-[#fffdf8] tabular-nums">
                {summaryStats.correct} / {questions.length}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#718096] dark:text-[#b4bfd0]">Точність</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#82632c] dark:text-[#d6ad62] tabular-nums">
                {percent}%
              </p>
            </div>
            {mode === 'nmt' && (
              <div>
                <p className="text-xs text-[#718096] dark:text-[#b4bfd0]">Бал за шкалою НМТ</p>
                <p className="mt-1 font-display text-2xl font-bold text-[#b68a42] dark:text-[#e4c783] tabular-nums">
                  {summaryStats.nmtScaleScore === 0
                    ? 'Не складено'
                    : `${summaryStats.nmtScaleScore} / 200`}
                </p>
              </div>
            )}
            <div>
              <p className="text-xs text-[#718096] dark:text-[#b4bfd0]">Помилок</p>
              <p className="mt-1 font-display text-2xl font-bold text-[#101b2d] dark:text-[#fffdf8] tabular-nums">
                {questions.length - summaryStats.correct}
              </p>
            </div>
          </div>

          {(mode === 'diagnostic' || mode === 'nmt') && (
            <div className="mt-6 pt-6 border-t border-[#e9e1d3] dark:border-[#2a3b58]">
              <h3 className="font-display text-base font-bold text-[#101b2d] dark:text-[#fffdf8] mb-3">
                Результати за історичними періодами
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {ERAS.map((era) => {
                  const stat = summaryStats.eraBreakdown[era.id];
                  if (!stat) return null;
                  const ratio = Math.round((stat.correct / stat.total) * 100);
                  return (
                    <div
                      key={era.id}
                      className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] p-3 bg-[#f7f1e5]/60 dark:bg-[#0e1726]"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-[#101b2d] dark:text-[#efe7d8] truncate">
                          {era.shortTitle}
                        </span>
                        <span className="font-mono-num text-[#718096] dark:text-[#b4bfd0] shrink-0">
                          {stat.correct}/{stat.total} ({ratio}%)
                        </span>
                      </div>
                      <div className="mt-2 h-2 rounded-full bg-[#eee8dc] dark:bg-[#1c2c44] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            ratio >= 75
                              ? 'bg-[#477b62]'
                              : ratio >= 50
                              ? 'vh-gold-bar'
                              : 'bg-[#b85c52]'
                          }`}
                          style={{ width: `${ratio}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Review answers */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
              Розбір запитань і пояснення
            </h3>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-[#fffdf8] dark:bg-[#131f33] border border-[#e9e1d3] dark:border-[#2a3b58]">
              <button
                type="button"
                onClick={() => setReviewFilter('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                  reviewFilter === 'all'
                    ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                    : 'text-[#718096] dark:text-[#b4bfd0]'
                }`}
              >
                Усі ({questions.length})
              </button>
              <button
                type="button"
                onClick={() => setReviewFilter('mistakes')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[36px] ${
                  reviewFilter === 'mistakes'
                    ? 'bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                    : 'text-[#718096] dark:text-[#b4bfd0]'
                }`}
              >
                Лише помилки ({questions.length - summaryStats.correct})
              </button>
            </div>
          </div>

          {reviewItems.length === 0 ? (
            <div className="rounded-[18px] border border-[#477b62]/50 bg-[#e8f0e9] dark:bg-[#173326] p-6 text-center text-sm font-medium text-[#2e5a44] dark:text-[#86d8af]">
              Жодної помилки — бездоганний результат!
            </div>
          ) : (
            reviewItems.map((q) => {
              const userAns = answers[q.id];
              const isCorrect = userAns === q.correctIndex;
              return (
                <div
                  key={q.id}
                  className="rounded-[18px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 space-y-3 vh-shadow"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#718096] dark:text-[#b4bfd0]">
                    <span>
                      Формат: {q.format} · {q.lessonTitle}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        isCorrect
                          ? 'text-[#477b62] dark:text-[#78d2a4]'
                          : 'text-[#b85c52] dark:text-[#f29d93]'
                      }`}
                    >
                      {isCorrect ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Правильно
                        </>
                      ) : (
                        <>
                          <XCircle className="w-3.5 h-3.5" />
                          {userAns === undefined ? 'Без відповіді' : 'Помилка'}
                        </>
                      )}
                    </span>
                  </div>

                  {q.sourceQuote && (
                    <blockquote className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f4ecd9]/65 dark:bg-[#0e1726] p-3.5 text-sm italic text-[#243044] dark:text-[#e5dec9]">
                      {q.sourceQuote}
                    </blockquote>
                  )}

                  <p className="text-sm font-semibold text-[#101b2d] dark:text-[#fffdf8] whitespace-pre-line">
                    {q.prompt}
                  </p>

                  <div className="text-xs space-y-1 text-[#526075] dark:text-[#b4bfd0]">
                    <p>
                      <span className="font-bold text-[#477b62] dark:text-[#78d2a4]">
                        Правильна відповідь:
                      </span>{' '}
                      {q.options[q.correctIndex]}
                    </p>
                    {!isCorrect && userAns !== undefined && (
                      <p>
                        <span className="font-bold text-[#b85c52] dark:text-[#f29d93]">
                          Ваша відповідь:
                        </span>{' '}
                        {q.options[userAns]}
                      </p>
                    )}
                  </div>

                  <p className="text-sm text-[#243044] dark:text-[#e5dec9] pt-2 border-t border-[#e9e1d3] dark:border-[#2a3b58]">
                    <span className="font-bold text-[#101b2d] dark:text-[#d6ad62]">
                      Пояснення:{' '}
                    </span>
                    {q.explanation}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header bar */}
      <div className="rounded-[18px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 vh-shadow">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#82632c] dark:text-[#d6ad62] font-semibold">
            <span>
              Питання {currentIndex + 1} з {questions.length}
            </span>
            <span aria-hidden="true">·</span>
            <span>Формат: {currentQuestion.format}</span>
            {subtitle && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{subtitle}</span>
              </>
            )}
          </div>
          <h3 className="mt-0.5 font-display text-base sm:text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] truncate">
            {title}
          </h3>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {enableTimerSeconds ? (
            <div className="inline-flex items-center gap-1.5 text-sm font-mono-num font-semibold text-[#101b2d] dark:text-[#e4c783]">
              <Clock className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
              <span>{formatTimer(secondsLeft)}</span>
            </div>
          ) : null}

          <button
            type="button"
            onClick={onRestart}
            title="Оновити набір запитань"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f1eadc] dark:bg-[#192840] text-xs font-semibold text-[#101b2d] dark:text-[#efe7d8] hover:brightness-95 transition-all whitespace-nowrap shrink-0 min-h-[42px]"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>{mode === 'diagnostic' ? 'Новий набір' : 'Перезапустити'}</span>
          </button>
        </div>
      </div>

      {/* Question progress buttons */}
      <div className="flex flex-wrap gap-1.5">
        {questions.map((q, idx) => {
          const ans = answers[q.id];
          const isCurr = idx === currentIndex;
          const isCorrect = ans !== undefined && ans === q.correctIndex;
          const isWrong = ans !== undefined && ans !== q.correctIndex;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              className={`h-9 min-w-[34px] px-2 rounded-lg text-xs font-mono-num font-semibold transition-colors ${
                isCurr
                  ? 'ring-2 ring-[#d6ad62] bg-[#101b2d] text-[#d6ad62]'
                  : isCorrect
                  ? 'bg-[#e8f0e9] dark:bg-[#173326] text-[#2e5a44] dark:text-[#86d8af] border border-[#477b62]/40'
                  : isWrong
                  ? 'bg-[#f8e6e4] dark:bg-[#3a1f1d] text-[#9c3e35] dark:text-[#f29d93] border border-[#b85c52]/40'
                  : 'bg-[#fffdf8] dark:bg-[#131f33] text-[#718096] dark:text-[#b4bfd0] border border-[#e9e1d3] dark:border-[#2a3b58] hover:border-[#d6ad62]'
              }`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {/* Main question card */}
      <div className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-7 space-y-5 vh-shadow">
        <div className="text-xs font-medium text-[#718096] dark:text-[#b4bfd0]">
          {currentQuestion.lessonTitle}
        </div>

        {currentQuestion.sourceQuote && (
          <div className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f4ecd9]/75 dark:bg-[#0e1726] p-4 space-y-1.5">
            <p className="text-sm italic leading-relaxed text-[#243044] dark:text-[#e5dec9]">
              {currentQuestion.sourceQuote}
            </p>
            {currentQuestion.sourceAttribution && (
              <p className="text-xs text-[#718096] dark:text-[#b4bfd0]">
                — {currentQuestion.sourceAttribution}
              </p>
            )}
          </div>
        )}

        <h4 className="font-display text-lg sm:text-xl font-bold leading-relaxed text-[#101b2d] dark:text-[#fffdf8] whitespace-pre-line">
          {currentQuestion.prompt}
        </h4>

        <div className="space-y-2.5">
          {currentQuestion.options.map((opt, idx) => {
            const isSelected = selectedOption === idx;
            const isCorrectOption = idx === currentQuestion.correctIndex;

            let optionClasses =
              'border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0e1726] hover:border-[#d6ad62] text-[#243044] dark:text-[#efe7d8]';
            if (isAnswered) {
              if (isCorrectOption) {
                optionClasses =
                  'border-[#477b62] bg-[#e8f0e9] dark:bg-[#173326] text-[#1d3e2d] dark:text-[#b5ecd0]';
              } else if (isSelected && !isCorrectOption) {
                optionClasses =
                  'border-[#b85c52] bg-[#f8e6e4] dark:bg-[#3a1f1d] text-[#6d2922] dark:text-[#f8bcbc]';
              } else {
                optionClasses =
                  'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/40 dark:bg-[#0c1422]/60 text-[#718096]';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={isAnswered}
                onClick={() => handleSelectOption(idx)}
                className={`w-full text-left rounded-xl border p-3.5 sm:p-4 flex items-start gap-3 transition-colors min-h-[50px] ${optionClasses}`}
              >
                <span className="w-7 h-7 rounded-lg border border-current/25 flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                  {currentQuestion.format === 'правда/міф' ? (idx === 0 ? '✓' : '✕') : LETTERS[idx]}
                </span>
                <span className="text-sm sm:text-base leading-snug flex-1">{opt}</span>
                {isAnswered && isCorrectOption && (
                  <CheckCircle2 className="w-5 h-5 text-[#477b62] dark:text-[#78d2a4] shrink-0 mt-0.5" />
                )}
                {isAnswered && isSelected && !isCorrectOption && (
                  <XCircle className="w-5 h-5 text-[#b85c52] dark:text-[#f29d93] shrink-0 mt-0.5" />
                )}
              </button>
            );
          })}
        </div>

        {/* Immediate detailed explanation after each answer */}
        {isAnswered && (
          <div
            className={`rounded-xl border p-4 space-y-2 ${
              selectedOption === currentQuestion.correctIndex
                ? 'border-[#477b62]/60 bg-[#e8f0e9]/75 dark:bg-[#173326]'
                : 'border-[#d6ad62] bg-[#fbf5e8] dark:bg-[#1b2b44]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#101b2d] dark:text-[#fffdf8]">
                {selectedOption === currentQuestion.correctIndex
                  ? 'Правильно! Детальне пояснення:'
                  : 'Неправильно. Розбір відповіді:'}
              </span>
              {onAskAi && (
                <button
                  type="button"
                  onClick={() =>
                    onAskAi(
                      `Поясни детальніше це тестове питання з НМТ: "${currentQuestion.prompt}" (правильна відповідь: "${currentQuestion.options[currentQuestion.correctIndex]}").`,
                      { topicTitle: currentQuestion.lessonTitle, mode: 'question' },
                    )
                  }
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#82632c] dark:text-[#d6ad62] hover:underline whitespace-nowrap shrink-0"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Запитати ШІ</span>
                </button>
              )}
            </div>
            <p className="text-sm leading-relaxed text-[#243044] dark:text-[#e5dec9]">
              {currentQuestion.explanation}
            </p>
          </div>
        )}

        {/* Footer navigation */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#f1eadc] dark:bg-[#192840] text-sm font-semibold text-[#101b2d] dark:text-[#efe7d8] disabled:opacity-40 hover:brightness-95 transition-all min-h-[44px] whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Назад</span>
          </button>

          <div className="flex items-center gap-3">
            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-sm font-bold hover:brightness-110 transition-all min-h-[44px] whitespace-nowrap shrink-0"
              >
                <span>Наступне</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#d6ad62] text-[#101b2d] text-sm font-bold hover:brightness-105 transition-all min-h-[44px] whitespace-nowrap shrink-0"
              >
                <span>Завершити тест ({answeredCount}/{questions.length})</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
