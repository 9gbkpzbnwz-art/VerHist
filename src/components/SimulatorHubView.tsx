import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  Clock,
  Compass,
  History,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { generateDiagnosticSet, generateTrialNmtSet } from '../data/questionBuilder';
import { QuizRunner } from './QuizRunner';
import type { AiChatContext, QuizAttemptSummary, QuizQuestion, UserProfileState } from '../types';

interface SimulatorHubViewProps {
  profile: UserProfileState;
  onRecordAttempt: (summary: QuizAttemptSummary) => void;
  onRecordDiagnosticSeenIds: (ids: string[], cycleReset: boolean) => void;
  onAskAi: (prompt: string, context?: AiChatContext) => void;
}

export const SimulatorHubView: React.FC<SimulatorHubViewProps> = ({
  profile,
  onRecordAttempt,
  onRecordDiagnosticSeenIds,
  onAskAi,
}) => {
  const [activeSession, setActiveSession] = useState<{
    mode: 'diagnostic' | 'nmt';
    questions: QuizQuestion[];
    enableTimerSeconds?: number;
  } | null>(null);
  const [useNmtTimer, setUseNmtTimer] = useState(true);

  const startDiagnostic = () => {
    const { questions, usedIds, cycleReset } = generateDiagnosticSet(
      profile.seenDiagnosticIds,
      24,
    );
    onRecordDiagnosticSeenIds(usedIds, cycleReset);
    setActiveSession({
      mode: 'diagnostic',
      questions,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const startTrialNmt = () => {
    const questions = generateTrialNmtSet();
    setActiveSession({
      mode: 'nmt',
      questions,
      enableTimerSeconds: useNmtTimer ? 60 * 60 : undefined,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const simulatorAttempts = profile.attempts.filter(
    (a) => a.mode === 'diagnostic' || a.mode === 'nmt',
  );

  if (activeSession) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveSession(null)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#f1eadc] dark:bg-[#192840] text-sm font-semibold text-[#101b2d] dark:text-[#efe7d8] hover:brightness-95 transition-all min-h-[44px]"
          >
            ← До вибору тестування
          </button>
          <span className="text-xs text-[#718096] dark:text-[#b4bfd0]">
            {activeSession.mode === 'diagnostic'
              ? 'Кожен запуск формує новий набір завдань'
              : 'Пробний НМТ · 32 завдання за шкалою 100–200'}
          </span>
        </div>

        <QuizRunner
          mode={activeSession.mode}
          title={
            activeSession.mode === 'diagnostic'
              ? 'Діагностика знань НМТ'
              : 'Пробний НМТ з історії України'
          }
          subtitle={
            activeSession.mode === 'diagnostic'
              ? 'Оновлений набір · 24 запитання'
              : 'Усі 6 періодів · 32 запитання'
          }
          questions={activeSession.questions}
          enableTimerSeconds={activeSession.enableTimerSeconds}
          onComplete={onRecordAttempt}
          onRestart={() => {
            if (activeSession.mode === 'diagnostic') {
              startDiagnostic();
            } else {
              startTrialNmt();
            }
          }}
          onExit={() => setActiveSession(null)}
          onAskAi={onAskAi}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <section className="rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 sm:p-8 space-y-2 vh-shadow">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#82632c] dark:text-[#d6ad62]">
          Перевірка готовності до іспиту
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
          Діагностика знань і Пробний НМТ
        </h1>
        <p className="text-sm sm:text-base text-[#526075] dark:text-[#b4bfd0] max-w-3xl leading-relaxed">
          Визначте сильні й слабкі періоди перед підготовкою або пройдіть повноцінний пробний НМТ на 32 запитання з автоматичним перерахунком у рейтингову шкалу 100–200 балів.
        </p>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Diagnostic Card */}
        <article className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 flex flex-col justify-between gap-6 vh-shadow">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#f4ecd9] dark:bg-[#1b2b44] border border-[#d6ad62]/60 flex items-center justify-center text-[#82632c] dark:text-[#d6ad62]">
                <Compass className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-[#82632c] dark:text-[#d6ad62] tabular-nums">
                24 запитання · завжди новий набір
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
                Діагностика знань
              </h2>
              <p className="text-sm text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                Охоплює всі 6 історичних періодів та 7 форматів тестів. При кожному відкритті або перезапуску формується новий неповторюваний набір із поясненням кожної відповіді.
              </p>
            </div>

            <ul className="space-y-2 text-sm text-[#243044] dark:text-[#e5dec9]">
              <li className="flex items-center gap-2">
                <RefreshCw className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62] shrink-0" />
                <span>Автоматичне оновлення набору без повторів ({profile.seenDiagnosticIds.length} вже пройдено)</span>
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62] shrink-0" />
                <span>Миттєвий розбір і статистика за кожною епохою</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={startDiagnostic}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-sm font-bold hover:brightness-110 transition-all inline-flex items-center justify-center gap-2"
          >
            <span>Розпочати діагностику (новий набір)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </article>

        {/* Trial NMT Card */}
        <article className="rounded-[20px] border border-[#d6ad62]/80 bg-[#fbf5e8] dark:bg-[#1a2840] p-6 flex flex-col justify-between gap-6 vh-shadow">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="w-11 h-11 rounded-xl bg-[#d6ad62]/25 border border-[#d6ad62] flex items-center justify-center text-[#82632c] dark:text-[#d6ad62]">
                <Award className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-[#82632c] dark:text-[#d6ad62] tabular-nums">
                32 запитання · шкала 100–200
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
                Пробний НМТ
              </h2>
              <p className="text-sm text-[#243044] dark:text-[#e5dec9] leading-relaxed">
                Симуляція реального блоку НМТ: 32 запитання, збалансованих за вагою тем від Давньої доби до сучасної України, з офіційною таблицею переведення тестових балів у шкалу 100–200.
              </p>
            </div>

            <label className="flex items-center gap-3 p-3.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] cursor-pointer">
              <input
                type="checkbox"
                checked={useNmtTimer}
                onChange={(e) => setUseNmtTimer(e.target.checked)}
                className="w-4 h-4 accent-[#101b2d] dark:accent-[#d6ad62]"
              />
              <div className="flex items-center gap-2 text-sm text-[#243044] dark:text-[#efe7d8]">
                <Clock className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62] shrink-0" />
                <span>Увімкнути екзаменаційний таймер (60 хвилин)</span>
              </div>
            </label>
          </div>

          <button
            type="button"
            onClick={startTrialNmt}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#d6ad62] text-[#101b2d] text-sm font-bold hover:brightness-105 transition-all inline-flex items-center justify-center gap-2 shadow-[0_4px_12px_rgba(0,0,0,0.1)]"
          >
            <span>Запустити пробний НМТ (32 запитання)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </article>
      </div>

      {/* History of simulator attempts */}
      <section className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 space-y-4 vh-shadow">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
            <History className="w-5 h-5 text-[#82632c] dark:text-[#d6ad62]" />
            <span>Останні результати симулятора</span>
          </h2>
          <span className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
            {simulatorAttempts.length} спроб
          </span>
        </div>

        {simulatorAttempts.length === 0 ? (
          <p className="text-sm text-[#718096] dark:text-[#b4bfd0]">
            Ви ще не проходили діагностику чи пробний НМТ. Оберіть один із режимів вище, щоб зафіксувати перший результат.
          </p>
        ) : (
          <div className="divide-y divide-[#e9e1d3] dark:divide-[#2a3b58]">
            {simulatorAttempts.slice(0, 8).map((attempt) => {
              const pct = Math.round((attempt.score / attempt.total) * 100);
              return (
                <div
                  key={attempt.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[#101b2d] dark:text-[#fffdf8]">
                      {attempt.title}
                    </p>
                    <p className="text-xs text-[#718096] dark:text-[#b4bfd0]">
                      {new Date(attempt.completedAt).toLocaleString('uk-UA', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-4 tabular-nums">
                    <span className="font-bold text-[#101b2d] dark:text-[#fffdf8]">
                      {attempt.score}/{attempt.total} ({pct}%)
                    </span>
                    {attempt.nmtScaleScore !== undefined && (
                      <span className="font-bold text-[#82632c] dark:text-[#d6ad62]">
                        {attempt.nmtScaleScore === 0
                          ? 'Поріг не складено'
                          : `${attempt.nmtScaleScore} б.`}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
