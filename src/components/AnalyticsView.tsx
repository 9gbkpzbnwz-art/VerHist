import React, { useMemo } from 'react';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  BrainCircuit,
  TrendingUp,
} from 'lucide-react';
import { ERAS } from '../data/eras';
import { ALL_LESSONS } from '../data/lessons';
import { MNEMONICS } from '../data/mnemonics';
import { calculateNmtScore } from '../data/questionBuilder';
import type { UserProfileState } from '../types';

interface AnalyticsViewProps {
  profile: UserProfileState;
  onOpenLesson: (lessonId: string) => void;
  onOpenSimulator: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  profile,
  onOpenLesson,
  onOpenSimulator,
}) => {
  const stats = useMemo(() => {
    const scoreEntries = Object.entries(profile.lessonScores);
    const totalAttemptedQuestions = profile.attempts.reduce((acc, a) => acc + a.total, 0);
    const totalCorrectQuestions = profile.attempts.reduce((acc, a) => acc + a.score, 0);

    const avgAccuracy =
      totalAttemptedQuestions > 0
        ? Math.round((totalCorrectQuestions / totalAttemptedQuestions) * 100)
        : scoreEntries.length > 0
        ? Math.round(
            (scoreEntries.reduce((acc, [, v]) => acc + v.best / v.total, 0) /
              scoreEntries.length) *
              100,
          )
        : 0;

    const nmtAttempts = profile.attempts.filter(
      (a) => a.mode === 'nmt' && a.nmtScaleScore !== undefined,
    );
    const latestNmtScore =
      nmtAttempts.length > 0
        ? nmtAttempts[0].nmtScaleScore!
        : totalAttemptedQuestions > 0
        ? calculateNmtScore(Math.round((avgAccuracy / 100) * 32), 32)
        : null;

    const eraMap: Record<number, { correct: number; total: number; completedCount: number; lessonTotal: number }> = {};
    for (const era of ERAS) {
      const eraLessons = ALL_LESSONS.filter((l) => l.eraId === era.id);
      const completedInEra = eraLessons.filter((l) =>
        profile.completedLessons.includes(l.id),
      ).length;
      eraMap[era.id] = {
        correct: 0,
        total: 0,
        completedCount: completedInEra,
        lessonTotal: eraLessons.length,
      };
    }

    for (const attempt of profile.attempts) {
      if (attempt.eraBreakdown) {
        for (const [eraIdStr, val] of Object.entries(attempt.eraBreakdown)) {
          const eid = Number(eraIdStr);
          if (eraMap[eid]) {
            eraMap[eid].correct += val.correct;
            eraMap[eid].total += val.total;
          }
        }
      } else if (attempt.lessonId) {
        const lesson = ALL_LESSONS.find((l) => l.id === attempt.lessonId);
        if (lesson && eraMap[lesson.eraId]) {
          eraMap[lesson.eraId].correct += attempt.score;
          eraMap[lesson.eraId].total += attempt.total;
        }
      }
    }

    let weakestEra = ERAS[0];
    let lowestScore = Infinity;
    for (const era of ERAS) {
      const eStat = eraMap[era.id];
      const testPct = eStat.total > 0 ? eStat.correct / eStat.total : 0.49;
      const compPct = eStat.completedCount / Math.max(1, eStat.lessonTotal);
      const combined = eStat.total > 0 ? testPct * 0.7 + compPct * 0.3 : compPct * 0.5;
      if (combined < lowestScore) {
        lowestScore = combined;
        weakestEra = era;
      }
    }

    const recommendedLesson =
      ALL_LESSONS.find(
        (l) => l.eraId === weakestEra.id && !profile.completedLessons.includes(l.id),
      ) ?? ALL_LESSONS.find((l) => l.eraId === weakestEra.id) ?? ALL_LESSONS[0];

    return {
      avgAccuracy,
      latestNmtScore,
      hasRealNmt: nmtAttempts.length > 0,
      eraMap,
      weakestEra,
      recommendedLesson,
    };
  }, [profile]);

  const completionPct = Math.round(
    (profile.completedLessons.length / ALL_LESSONS.length) * 100,
  );

  return (
    <div className="space-y-8">
      <section className="rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 sm:p-8 space-y-2 vh-shadow">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#82632c] dark:text-[#d6ad62]">
          Особистий літопис і статистика
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
          Мій прогрес та аналітика НМТ
        </h1>
        <p className="text-sm sm:text-base text-[#526075] dark:text-[#b4bfd0] max-w-3xl">
          Відстежуйте прогрес по 38 уроках, точність відповідей за історичними епохами та прогноз рейтингового балу НМТ.
        </p>
      </section>

      {/* Top KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-[18px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-4 sm:p-5 space-y-1.5 vh-shadow">
          <div className="flex items-center justify-between text-[#718096] dark:text-[#b4bfd0] text-xs">
            <span>Опрацьовано уроків</span>
            <BookOpen className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
          </div>
          <p className="font-display text-2xl sm:text-[28px] font-bold text-[#101b2d] dark:text-[#fffdf8] tabular-nums">
            {profile.completedLessons.length}/{ALL_LESSONS.length}
          </p>
          <p className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
            {completionPct}% програми
          </p>
        </div>

        <div className="rounded-[18px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-4 sm:p-5 space-y-1.5 vh-shadow">
          <div className="flex items-center justify-between text-[#718096] dark:text-[#b4bfd0] text-xs">
            <span>Середня точність</span>
            <TrendingUp className="w-4 h-4 text-[#477b62] dark:text-[#78d2a4]" />
          </div>
          <p className="font-display text-2xl sm:text-[28px] font-bold text-[#101b2d] dark:text-[#fffdf8] tabular-nums">
            {profile.attempts.length > 0 ? `${stats.avgAccuracy}%` : '—'}
          </p>
          <p className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
            За {profile.attempts.length} тестами
          </p>
        </div>

        <div className="rounded-[18px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-4 sm:p-5 space-y-1.5 vh-shadow">
          <div className="flex items-center justify-between text-[#718096] dark:text-[#b4bfd0] text-xs">
            <span>{stats.hasRealNmt ? 'Останній НМТ' : 'Прогноз НМТ'}</span>
            <Award className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
          </div>
          <p className="font-display text-2xl sm:text-[28px] font-bold text-[#82632c] dark:text-[#d6ad62] tabular-nums">
            {stats.latestNmtScore === null
              ? '—'
              : stats.latestNmtScore === 0
              ? 'Нижче 100'
              : stats.latestNmtScore}
          </p>
          <p className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
            Ціль: {profile.goalScore} балів
          </p>
        </div>

        <div className="rounded-[18px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-4 sm:p-5 space-y-1.5 vh-shadow">
          <div className="flex items-center justify-between text-[#718096] dark:text-[#b4bfd0] text-xs">
            <span>Засвоєно дат</span>
            <BrainCircuit className="w-4 h-4 text-[#82632c] dark:text-[#d6ad62]" />
          </div>
          <p className="font-display text-2xl sm:text-[28px] font-bold text-[#101b2d] dark:text-[#fffdf8] tabular-nums">
            {profile.masteredMnemonics.length}/{MNEMONICS.length}
          </p>
          <p className="text-xs text-[#718096] dark:text-[#b4bfd0]">
            Розділ «Асоціації»
          </p>
        </div>
      </div>

      {/* Per-Era Breakdown + Recommendation */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 space-y-5 vh-shadow">
          <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#82632c] dark:text-[#d6ad62]" />
            <span>Успішність за 6 історичними періодами</span>
          </h2>

          <div className="space-y-4">
            {ERAS.map((era) => {
              const eStat = stats.eraMap[era.id];
              const accuracyPct =
                eStat.total > 0 ? Math.round((eStat.correct / eStat.total) * 100) : null;
              const barPct =
                accuracyPct !== null
                  ? accuracyPct
                  : Math.round((eStat.completedCount / eStat.lessonTotal) * 100);

              return (
                <div key={era.id} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div>
                      <span className="font-bold text-[#101b2d] dark:text-[#fffdf8]">
                        {era.shortTitle}
                      </span>
                      <span className="ml-2 text-xs text-[#718096] dark:text-[#b4bfd0]">
                        {era.topicRange}
                      </span>
                    </div>
                    <div className="text-xs text-[#526075] dark:text-[#b4bfd0] tabular-nums">
                      Уроки: {eStat.completedCount}/{eStat.lessonTotal}
                      {accuracyPct !== null ? ` · Точність: ${accuracyPct}%` : ' · Тести ще не складено'}
                    </div>
                  </div>
                  <div className="h-[9px] rounded-full bg-[#eee8dc] dark:bg-[#1c2c44] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        accuracyPct === null
                          ? 'vh-gold-bar'
                          : accuracyPct >= 75
                          ? 'bg-[#477b62]'
                          : accuracyPct >= 50
                          ? 'vh-gold-bar'
                          : 'bg-[#b85c52]'
                      }`}
                      style={{ width: `${Math.max(4, barPct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Weakest Era Focus Recommendation */}
        <section className="lg:col-span-4 rounded-[20px] border border-[#d6ad62]/80 bg-[#fbf5e8] dark:bg-[#1a2840] p-6 flex flex-col justify-between gap-5 vh-shadow">
          <div className="space-y-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
              Рекомендація для наступного кроку
            </p>
            <h2 className="font-display text-xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
              Підсильте період: {stats.weakestEra.shortTitle}
            </h2>
            <p className="text-sm text-[#243044] dark:text-[#e5dec9] leading-relaxed">
              {stats.weakestEra.description}
            </p>
            <div className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-4 space-y-1">
              <p className="text-xs text-[#718096] dark:text-[#b4bfd0]">
                Рекомендований урок:
              </p>
              <p className="font-display text-sm font-bold text-[#101b2d] dark:text-[#fffdf8]">
                {stats.recommendedLesson.title}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onOpenLesson(stats.recommendedLesson.id)}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-sm font-bold hover:brightness-110 transition-all inline-flex items-center justify-center gap-2"
            >
              <span>Відкрити урок</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenSimulator}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-[#101b2d] dark:text-[#efe7d8] text-sm font-semibold hover:border-[#d6ad62] transition-colors"
            >
              Пройти діагностику знань
            </button>
          </div>
        </section>
      </div>

      {/* Recent Attempts Table */}
      <section className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 space-y-4 vh-shadow">
        <h2 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8]">
          Хроніка тестувань
        </h2>
        {profile.attempts.length === 0 ? (
          <p className="text-sm text-[#718096] dark:text-[#b4bfd0]">
            Тут з’являться ваші результати після першого пройденого тесту уроку, діагностики або пробного НМТ.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#e9e1d3] dark:border-[#2a3b58] text-xs text-[#718096] dark:text-[#b4bfd0]">
                  <th className="py-2.5 pr-4 font-semibold">Назва</th>
                  <th className="py-2.5 pr-4 font-semibold">Тип</th>
                  <th className="py-2.5 pr-4 font-semibold">Результат</th>
                  <th className="py-2.5 font-semibold">Дата</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e9e1d3] dark:divide-[#2a3b58]">
                {profile.attempts.slice(0, 15).map((attempt) => {
                  const pct = Math.round((attempt.score / attempt.total) * 100);
                  return (
                    <tr key={attempt.id}>
                      <td className="py-3 pr-4 font-semibold text-[#101b2d] dark:text-[#fffdf8]">
                        {attempt.title}
                      </td>
                      <td className="py-3 pr-4 text-[#718096] dark:text-[#b4bfd0] whitespace-nowrap">
                        {attempt.mode === 'nmt'
                          ? 'Пробний НМТ'
                          : attempt.mode === 'diagnostic'
                          ? 'Діагностика'
                          : attempt.mode === 'atlas'
                          ? 'Історичний атлас'
                          : 'Урок'}
                      </td>
                      <td className="py-3 pr-4 tabular-nums font-bold text-[#101b2d] dark:text-[#fffdf8] whitespace-nowrap">
                        {attempt.score}/{attempt.total} ({pct}%)
                        {attempt.nmtScaleScore !== undefined && attempt.nmtScaleScore > 0
                          ? ` · ${attempt.nmtScaleScore} б.`
                          : ''}
                      </td>
                      <td className="py-3 text-[#718096] dark:text-[#b4bfd0] tabular-nums whitespace-nowrap">
                        {new Date(attempt.completedAt).toLocaleDateString('uk-UA')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
