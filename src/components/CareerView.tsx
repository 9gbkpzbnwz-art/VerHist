import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  Compass,
  ExternalLink,
  GraduationCap,
  MapPin,
  RotateCcw,
  Search,
  Sparkles,
  Target,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import {
  CAREER_CATEGORIES,
  CAREER_QUESTIONS,
  DIMENSION_INFO,
  PROFESSIONS,
  evaluateCareerTest,
} from '../data/careers';
import { calculateNmtScore } from '../data/questionBuilder';
import { UNIVERSITIES, UNIVERSITY_CITIES } from '../data/universities';
import type {
  AiChatContext,
  CareerCategory,
  CareerDimension,
  CareerTestResult,
  ProfessionProfile,
  UniversityCity,
  UniversityProfile,
  UniversityProgram,
  UserProfileState,
} from '../types';

interface CareerViewProps {
  profile: UserProfileState;
  onSaveCareerResult: (result: CareerTestResult) => void;
  onToggleFavoriteUniversity: (universityId: string) => void;
  onOpenSimulator: () => void;
  onAskAi: (prompt: string, context?: AiChatContext) => void;
}

type CareerMode = 'catalog' | 'test' | 'universities';
type ReadinessFilter = 'all' | 'budget' | 'contract';

interface RankedUniversityItem {
  university: UniversityProfile;
  displayedPrograms: UniversityProgram[];
  bestReadiness: 'budget' | 'contract' | 'stretch';
  bestGapToBudget: number;
  matchesTopCareerCount: number;
  bestProfessionRank: number;
}

export const CareerView: React.FC<CareerViewProps> = ({
  profile,
  onSaveCareerResult,
  onToggleFavoriteUniversity,
  onOpenSimulator,
  onAskAi,
}) => {
  const savedCareerResult = profile.careerResult;
  const favoriteUniversityIds = profile.favoriteUniversityIds ?? [];

  const [activeMode, setActiveMode] = useState<CareerMode>('catalog');
  const [categoryFilter, setCategoryFilter] = useState<CareerCategory | 'Усі'>('Усі');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProfessionId, setSelectedProfessionId] = useState<string | null>(null);

  // Career test state
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [showLiveResult, setShowLiveResult] = useState(Boolean(savedCareerResult));

  // University selection state
  const [uniProfessionFilter, setUniProfessionFilter] = useState<string>(
    savedCareerResult ? 'recommended' : 'all',
  );
  const [cityFilter, setCityFilter] = useState<UniversityCity | 'Усі міста'>('Усі міста');
  const [readinessFilter, setReadinessFilter] = useState<ReadinessFilter>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [uniSearchQuery, setUniSearchQuery] = useState('');
  const [manualScoreOverride, setManualScoreOverride] = useState<number | null>(null);

  const knowledgeStats = useMemo(() => {
    const scoreEntries = Object.entries(profile.lessonScores);
    const totalAttemptedQuestions = profile.attempts.reduce((acc, a) => acc + a.total, 0);
    const totalCorrectQuestions = profile.attempts.reduce((acc, a) => acc + a.score, 0);

    const avgAccuracy =
      totalAttemptedQuestions > 0
        ? Math.round((totalCorrectQuestions / totalAttemptedQuestions) * 100)
        : scoreEntries.length > 0
        ? Math.round(
            (scoreEntries.reduce((acc, [, v]) => acc + v.best / Math.max(1, v.total), 0) /
              scoreEntries.length) *
              100,
          )
        : 0;

    const nmtAttempts = profile.attempts.filter(
      (a) => a.mode === 'nmt' && a.nmtScaleScore !== undefined,
    );
    const latestNmtAttempt = nmtAttempts[0];
    const hasAnyTests = totalAttemptedQuestions > 0 || scoreEntries.length > 0;

    const estimatedScale =
      latestNmtAttempt && latestNmtAttempt.nmtScaleScore !== undefined
        ? latestNmtAttempt.nmtScaleScore
        : hasAnyTests
        ? calculateNmtScore(Math.round((avgAccuracy / 100) * 32), 32)
        : null;

    const thresholdNotPassed = estimatedScale === 0;
    const validTestScore =
      estimatedScale !== null && estimatedScale >= 100 ? estimatedScale : null;

    return {
      hasAnyTests,
      hasOfficialTrialNmt: Boolean(latestNmtAttempt),
      latestNmtScore: latestNmtAttempt?.nmtScaleScore,
      avgAccuracy,
      estimatedScale,
      validTestScore,
      thresholdNotPassed,
      attemptsCount: profile.attempts.length,
    };
  }, [profile.attempts, profile.lessonScores]);

  const clampedGoalScore = Math.min(200, Math.max(100, profile.goalScore || 165));
  const defaultBaselineScore = knowledgeStats.validTestScore ?? clampedGoalScore;
  const simulatedNmtScore = manualScoreOverride ?? defaultBaselineScore;

  const filteredProfessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PROFESSIONS.filter((p) => {
      if (categoryFilter !== 'Усі' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.shortTagline.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.responsibilities.some((r) => r.toLowerCase().includes(q)) ||
        p.suitedFor.some((s) => s.toLowerCase().includes(q)) ||
        p.nmtSubjects.some((n) => n.toLowerCase().includes(q))
      );
    });
  }, [categoryFilter, searchQuery]);

  const selectedProfession: ProfessionProfile | undefined = useMemo(
    () => PROFESSIONS.find((p) => p.id === selectedProfessionId),
    [selectedProfessionId],
  );

  const liveEvaluation = useMemo(() => {
    if (Object.keys(answers).length === CAREER_QUESTIONS.length) {
      return evaluateCareerTest(answers);
    }
    if (savedCareerResult && showLiveResult) {
      const scores = savedCareerResult.scores;
      const rankedProfessions = PROFESSIONS.map((profession) => {
        const dims = Object.keys(scores) as CareerDimension[];
        let dot = 0;
        let uSq = 0;
        let pSq = 0;
        for (const d of dims) {
          const u = scores[d] ?? 0;
          const p = profession.weights[d] ?? 0;
          dot += u * p;
          uSq += u * u;
          pSq += p * p;
        }
        const sim = uSq > 0 && pSq > 0 ? dot / (Math.sqrt(uSq) * Math.sqrt(pSq)) : 0;
        return {
          profession,
          matchPercent: Math.min(98, Math.max(48, Math.round(sim * 100))),
        };
      }).sort((a, b) => b.matchPercent - a.matchPercent);
      return {
        topDimension: savedCareerResult.topDimension,
        scores,
        rankedProfessions,
      };
    }
    return null;
  }, [answers, savedCareerResult, showLiveResult]);

  const activeTopProfessionIds = useMemo(() => {
    if (liveEvaluation) {
      return liveEvaluation.rankedProfessions.slice(0, 3).map((r) => r.profession.id);
    }
    return savedCareerResult?.topProfessionIds ?? [];
  }, [liveEvaluation, savedCareerResult]);

  const activeTopDimension =
    liveEvaluation?.topDimension ?? savedCareerResult?.topDimension ?? null;

  const effectiveUniProfessionFilter =
    uniProfessionFilter === 'recommended' && activeTopProfessionIds.length === 0
      ? 'all'
      : uniProfessionFilter;

  const rankedUniversities = useMemo<RankedUniversityItem[]>(() => {
    const q = uniSearchQuery.trim().toLowerCase();

    const items: RankedUniversityItem[] = [];

    for (const university of UNIVERSITIES) {
      if (cityFilter !== 'Усі міста' && university.city !== cityFilter) continue;
      if (onlyFavorites && !favoriteUniversityIds.includes(university.id)) continue;

      let candidatePrograms = university.programs;

      if (effectiveUniProfessionFilter === 'recommended' && activeTopProfessionIds.length > 0) {
        candidatePrograms = university.programs.filter((prog) =>
          activeTopProfessionIds.includes(prog.professionId),
        );
      } else if (
        effectiveUniProfessionFilter !== 'all' &&
        effectiveUniProfessionFilter !== 'recommended'
      ) {
        candidatePrograms = university.programs.filter(
          (prog) => prog.professionId === effectiveUniProfessionFilter,
        );
      }

      if (candidatePrograms.length === 0) continue;

      if (q) {
        const matchesUniversity =
          university.name.toLowerCase().includes(q) ||
          university.shortName.toLowerCase().includes(q) ||
          university.city.toLowerCase().includes(q) ||
          university.tagline.toLowerCase().includes(q);

        const matchingPrograms = candidatePrograms.filter(
          (prog) =>
            prog.specialtyName.toLowerCase().includes(q) ||
            prog.specialtyCode.toLowerCase().includes(q) ||
            prog.note.toLowerCase().includes(q),
        );

        if (!matchesUniversity && matchingPrograms.length === 0) continue;
        if (!matchesUniversity && matchingPrograms.length > 0) {
          candidatePrograms = matchingPrograms;
        }
      }

      // Filter by readiness if selected
      if (readinessFilter === 'budget') {
        candidatePrograms = candidatePrograms.filter((p) => simulatedNmtScore >= p.budgetMin);
      } else if (readinessFilter === 'contract') {
        candidatePrograms = candidatePrograms.filter((p) => simulatedNmtScore >= p.contractMin);
      }

      if (candidatePrograms.length === 0) continue;

      // Sort programs inside card: career match rank first, then closer/reached budget
      const sortedPrograms = [...candidatePrograms].sort((a, b) => {
        const aRank = activeTopProfessionIds.indexOf(a.professionId);
        const bRank = activeTopProfessionIds.indexOf(b.professionId);
        const aNorm = aRank === -1 ? 99 : aRank;
        const bNorm = bRank === -1 ? 99 : bRank;
        if (aNorm !== bNorm) return aNorm - bNorm;
        return a.budgetMin - b.budgetMin;
      });

      const hasBudget = sortedPrograms.some((p) => simulatedNmtScore >= p.budgetMin);
      const hasContract = sortedPrograms.some((p) => simulatedNmtScore >= p.contractMin);
      const bestReadiness: RankedUniversityItem['bestReadiness'] = hasBudget
        ? 'budget'
        : hasContract
        ? 'contract'
        : 'stretch';

      const bestGapToBudget = Math.min(
        ...sortedPrograms.map((p) => Math.max(0, p.budgetMin - simulatedNmtScore)),
      );

      const matchesTopCareerCount = sortedPrograms.filter((p) =>
        activeTopProfessionIds.includes(p.professionId),
      ).length;

      const bestProfessionRank = Math.min(
        ...sortedPrograms.map((p) => {
          const idx = activeTopProfessionIds.indexOf(p.professionId);
          return idx === -1 ? 99 : idx;
        }),
      );

      items.push({
        university,
        displayedPrograms: sortedPrograms,
        bestReadiness,
        bestGapToBudget,
        matchesTopCareerCount,
        bestProfessionRank,
      });
    }

    return items.sort((a, b) => {
      // 1. Career match rank
      if (a.bestProfessionRank !== b.bestProfessionRank) {
        return a.bestProfessionRank - b.bestProfessionRank;
      }
      // 2. Number of matching career programs
      if (b.matchesTopCareerCount !== a.matchesTopCareerCount) {
        return b.matchesTopCareerCount - a.matchesTopCareerCount;
      }
      // 3. Readiness tier
      const tierScore = (r: RankedUniversityItem['bestReadiness']) =>
        r === 'budget' ? 0 : r === 'contract' ? 1 : 2;
      if (tierScore(a.bestReadiness) !== tierScore(b.bestReadiness)) {
        return tierScore(a.bestReadiness) - tierScore(b.bestReadiness);
      }
      // 4. Closer budget target
      return a.bestGapToBudget - b.bestGapToBudget;
    });
  }, [
    activeTopProfessionIds,
    cityFilter,
    effectiveUniProfessionFilter,
    favoriteUniversityIds,
    onlyFavorites,
    readinessFilter,
    simulatedNmtScore,
    uniSearchQuery,
  ]);

  const uniReadinessSummary = useMemo(() => {
    let budgetCount = 0;
    let contractCount = 0;
    for (const item of rankedUniversities) {
      if (item.bestReadiness === 'budget') budgetCount += 1;
      else if (item.bestReadiness === 'contract') contractCount += 1;
    }
    return {
      total: rankedUniversities.length,
      budgetCount,
      contractCount,
    };
  }, [rankedUniversities]);

  const currentQuestion = CAREER_QUESTIONS[currentQuestionIdx];
  const answeredCount = Object.keys(answers).length;

  const handleSelectOption = (optionIndex: number) => {
    const nextAnswers = { ...answers, [currentQuestion.id]: optionIndex };
    setAnswers(nextAnswers);

    if (currentQuestionIdx < CAREER_QUESTIONS.length - 1) {
      setCurrentQuestionIdx((prev) => prev + 1);
    } else {
      const evaluated = evaluateCareerTest(nextAnswers);
      setShowLiveResult(true);
      setUniProfessionFilter('recommended');
      onSaveCareerResult({
        topDimension: evaluated.topDimension,
        scores: evaluated.scores,
        topProfessionIds: evaluated.rankedProfessions.slice(0, 3).map((r) => r.profession.id),
        completedAt: new Date().toISOString(),
      });
    }
  };

  const handleRestartTest = () => {
    setAnswers({});
    setCurrentQuestionIdx(0);
    setShowLiveResult(false);
    setActiveMode('test');
  };

  const handleOpenUniversitiesForProfession = (professionId: string) => {
    setSelectedProfessionId(null);
    setUniProfessionFilter(professionId);
    setCityFilter('Усі міста');
    setReadinessFilter('all');
    setOnlyFavorites(false);
    setActiveMode('universities');
  };

  const getProfessionTitle = (professionId: string) =>
    PROFESSIONS.find((p) => p.id === professionId)?.title ?? professionId;

  const renderProfessionDetail = (prof: ProfessionProfile) => (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => setSelectedProfessionId(null)}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-sm font-semibold text-[#101b2d] dark:text-[#efe7d8] hover:border-[#d6ad62] min-h-[44px]"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>До всіх професій</span>
      </button>

      <article className="rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 sm:p-8 space-y-6 vh-shadow">
        <div className="space-y-2 border-b border-[#e9e1d3] dark:border-[#2a3b58] pb-5">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#82632c] dark:text-[#d6ad62]">
            {prof.category}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
            {prof.title}
          </h2>
          <p className="text-base text-[#526075] dark:text-[#b4bfd0] leading-relaxed max-w-3xl">
            {prof.description}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h3 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
              <Briefcase className="w-5 h-5 text-[#82632c] dark:text-[#d6ad62]" />
              <span>Ключові обов’язки</span>
            </h3>
            <ul className="space-y-2.5 text-sm text-[#243044] dark:text-[#e5dec9]">
              {prof.responsibilities.map((item) => (
                <li key={item} className="flex items-start gap-2.5 leading-relaxed">
                  <span className="text-[#b68a42] font-bold mt-0.5">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-[#477b62] dark:text-[#6fd1a2]" />
              <span>Кому найкраще підходить</span>
            </h3>
            <ul className="space-y-2.5 text-sm text-[#243044] dark:text-[#e5dec9]">
              {prof.suitedFor.map((item) => (
                <li key={item} className="flex items-start gap-2.5 leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-[#477b62] dark:text-[#6fd1a2] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-[#e9e1d3] dark:border-[#2a3b58]">
          <div className="rounded-xl bg-[#fbf5e8] dark:bg-[#192840] p-4 space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62] flex items-center gap-1.5">
              <GraduationCap className="w-4 h-4" />
              <span>Орієнтир предметів НМТ</span>
            </p>
            <p className="text-sm font-semibold text-[#101b2d] dark:text-[#fffdf8]">
              {prof.nmtSubjects.join(' · ')}
            </p>
            <p className="text-xs text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
              {prof.historyConnection}
            </p>
          </div>

          <div className="rounded-xl bg-[#f7f1e5] dark:bg-[#0e1726] p-4 space-y-1.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
              Де можна працювати
            </p>
            <p className="text-sm text-[#243044] dark:text-[#e5dec9] leading-relaxed">
              {prof.workplaces.join(' · ')}
            </p>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => handleOpenUniversitiesForProfession(prof.id)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#d6ad62] text-[#101b2d] text-sm font-bold hover:brightness-105 transition-all min-h-[44px]"
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span>Підібрати університет для цієї професії</span>
          </button>

          <button
            type="button"
            onClick={() =>
              onAskAi(
                `Розкажи детальніше про професію «${prof.title}» в Україні: які спеціальності варто обрати у вишах, на що звернути увагу при вступі та які перші кроки можна зробити вже у 10–11 класі?`,
              )
            }
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#1e2f4a] text-white dark:text-[#efe7d8] border border-transparent dark:border-[#2a3b58] text-sm font-bold hover:brightness-110 transition-all min-h-[44px]"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Запитати ШІ про навчання та кар’єру</span>
          </button>
        </div>
      </article>
    </div>
  );

  const renderUniversitySelector = () => (
    <section className="space-y-6">
      {/* Two Real Test Inputs Summary Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Input 1: Knowledge Tests + NMT Score Simulator */}
        <div className="rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-6 space-y-4 vh-shadow">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#82632c] dark:text-[#d6ad62]">
                1 · Результат тестів знань VerHist
              </p>
              <h2 className="font-display text-xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
                Оцінка підготовки до НМТ
              </h2>
            </div>

            <div className="text-right shrink-0">
              <p className="font-display text-2xl sm:text-3xl font-bold text-[#101b2d] dark:text-[#d6ad62] font-mono-num tabular-nums">
                {simulatedNmtScore}
                <span className="text-sm font-normal text-[#718096] dark:text-[#b4bfd0]"> / 200</span>
              </p>
              <p className="text-[11px] text-[#718096] dark:text-[#b4bfd0]">
                {manualScoreOverride !== null
                  ? 'Модельований бал'
                  : knowledgeStats.validTestScore !== null
                  ? knowledgeStats.hasOfficialTrialNmt
                    ? 'За останнім пробним НМТ'
                    : 'Орієнтир за тестами VerHist'
                  : 'За твоєю ціллю НМТ'}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-[#fbf5e8] dark:bg-[#0e1726] border border-[#e9e1d3] dark:border-[#2a3b58] p-3.5 text-xs sm:text-sm text-[#243044] dark:text-[#e5dec9] space-y-2">
            {knowledgeStats.thresholdNotPassed ? (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-[#9e3b33] dark:text-[#f08c84] font-semibold">
                  У твоєму тесті поріг НМТ поки не складено (&lt; 5/32 б.). Підбір показує орієнтири за ціллю {clampedGoalScore} б.
                </span>
                <button
                  type="button"
                  onClick={onOpenSimulator}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#101b2d] dark:text-[#d6ad62] hover:underline shrink-0"
                >
                  <span>Перескласти НМТ</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : knowledgeStats.hasAnyTests ? (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {knowledgeStats.hasOfficialTrialNmt
                    ? `Пробний НМТ: ${knowledgeStats.latestNmtScore} / 200`
                    : `Орієнтир із тестів знань: ~${knowledgeStats.validTestScore} / 200`}
                  {' · '}
                  <span className="font-mono-num tabular-nums">
                    середня точність {knowledgeStats.avgAccuracy}%
                  </span>
                </span>
                <button
                  type="button"
                  onClick={onOpenSimulator}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#82632c] dark:text-[#d6ad62] hover:underline"
                >
                  <span>Оновити бал у симуляторі</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span>
                  Ти ще не проходив(ла) тести знань у VerHist — зараз підбір рахується за ціллю{' '}
                  <strong className="font-mono-num tabular-nums">{clampedGoalScore} б.</strong>
                </span>
                <button
                  type="button"
                  onClick={onOpenSimulator}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-xs font-bold shrink-0 min-h-[36px]"
                >
                  <span>Пройти пробний НМТ</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#526075] dark:text-[#b4bfd0]">
              <label htmlFor="uni-nmt-slider">Змоделювати свій конкурсний бал (100–200):</label>
              <div className="flex items-center gap-2">
                {knowledgeStats.validTestScore !== null && (
                  <button
                    type="button"
                    onClick={() => setManualScoreOverride(null)}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors min-h-[30px] ${
                      manualScoreOverride === null
                        ? 'border-[#b68a42] bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                        : 'border-[#e9e1d3] dark:border-[#2a3b58] text-[#526075] dark:text-[#b4bfd0] hover:border-[#d6ad62]'
                    }`}
                  >
                    З мого тесту ({knowledgeStats.validTestScore})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setManualScoreOverride(clampedGoalScore)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors min-h-[30px] ${
                    manualScoreOverride === clampedGoalScore
                      ? 'border-[#b68a42] bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                      : 'border-[#e9e1d3] dark:border-[#2a3b58] text-[#526075] dark:text-[#b4bfd0] hover:border-[#d6ad62]'
                  }`}
                >
                  Моя ціль ({clampedGoalScore})
                </button>
              </div>
            </div>

            <input
              id="uni-nmt-slider"
              type="range"
              min={100}
              max={200}
              step={1}
              value={simulatedNmtScore}
              onChange={(e) => setManualScoreOverride(Number(e.target.value))}
              className="w-full accent-[#b68a42] cursor-pointer"
            />

            <div className="flex justify-between text-[11px] text-[#718096] dark:text-[#b4bfd0] font-mono-num tabular-nums">
              <span>100</span>
              <span>130</span>
              <span>155</span>
              <span>175</span>
              <span>200</span>
            </div>
          </div>
        </div>

        {/* Input 2: Proforientation Career Test Result */}
        <div className="rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-6 flex flex-col justify-between gap-4 vh-shadow">
          <div className="space-y-3">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#82632c] dark:text-[#d6ad62]">
              2 · Результат тесту на профорієнтацію
            </p>

            {activeTopDimension && activeTopProfessionIds.length > 0 ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-display text-xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
                    {DIMENSION_INFO[activeTopDimension].title}
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveMode('test')}
                    className="text-xs font-bold text-[#82632c] dark:text-[#d6ad62] hover:underline"
                  >
                    Деталі тесту
                  </button>
                </div>

                <p className="text-xs sm:text-sm text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                  Твої топ-3 напрями:{' '}
                  <strong className="text-[#101b2d] dark:text-[#fffdf8]">
                    {activeTopProfessionIds.map((id) => getProfessionTitle(id)).join(' · ')}
                  </strong>
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setUniProfessionFilter('recommended')}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors min-h-[40px] ${
                      effectiveUniProfessionFilter === 'recommended'
                        ? 'border-[#b68a42] bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                        : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fbf5e8] dark:bg-[#0e1726] text-[#243044] dark:text-[#efe7d8] hover:border-[#d6ad62]'
                    }`}
                  >
                    Мої топ-3 професії за тестом
                  </button>
                  <button
                    type="button"
                    onClick={() => setUniProfessionFilter('all')}
                    className={`px-3.5 py-2 rounded-xl border text-xs font-semibold transition-colors min-h-[40px] ${
                      effectiveUniProfessionFilter === 'all'
                        ? 'border-[#b68a42] bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                        : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0e1726] text-[#526075] dark:text-[#b4bfd0] hover:border-[#d6ad62]'
                    }`}
                  >
                    Показати всі напрями
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <h2 className="font-display text-xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
                  Тест на професію ще не пройдено
                </h2>
                <p className="text-sm text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                  Пройди короткий профорієнтаційний тест із 10 запитань — і система автоматично відфільтрує університети під твої топ-3 професії, або обери спеціальність вручну нижче.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveMode('test')}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#d6ad62] text-[#101b2d] text-xs font-bold hover:brightness-105 transition-all min-h-[44px]"
                >
                  <Compass className="w-4 h-4 shrink-0" />
                  <span>Пройти тест на профорієнтацію</span>
                </button>
              </div>
            )}
          </div>

          <p className="text-[11px] text-[#718096] dark:text-[#b4bfd0] leading-relaxed border-t border-[#e9e1d3] dark:border-[#2a3b58] pt-3">
            Прохідні бали в каталозі — це орієнтир на основі конкурсного балу НМТ попередніх вступних кампаній (для окремих спеціальностей діють вагові коефіцієнти або творчий конкурс).
          </p>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="rounded-[20px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-4 sm:p-5 space-y-4 vh-shadow">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <label
              htmlFor="uni-profession-select"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62] mb-1.5"
            >
              Спеціальність / Професія
            </label>
            <select
              id="uni-profession-select"
              value={effectiveUniProfessionFilter}
              onChange={(e) => setUniProfessionFilter(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0e1726] text-sm font-medium text-[#101b2d] dark:text-[#efe7d8] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
            >
              {activeTopProfessionIds.length > 0 && (
                <option value="recommended">Мої топ-3 професії за тестом</option>
              )}
              <option value="all">Усі професії та спеціальності</option>
              {PROFESSIONS.map((prof) => (
                <option key={prof.id} value={prof.id}>
                  {prof.title}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-4">
            <label
              htmlFor="uni-readiness-select"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62] mb-1.5"
            >
              Шанс вступу за балом {simulatedNmtScore}
            </label>
            <select
              id="uni-readiness-select"
              value={readinessFilter}
              onChange={(e) => setReadinessFilter(e.target.value as ReadinessFilter)}
              className="w-full h-11 px-3.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0e1726] text-sm font-medium text-[#101b2d] dark:text-[#efe7d8] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
            >
              <option value="all">Усі варіанти (бюджет + контракт)</option>
              <option value="budget">Лише де проходжу на бюджет</option>
              <option value="contract">Де проходжу на контракт або бюджет</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="uni-search-input"
              className="block text-[11px] font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62] mb-1.5"
            >
              Пошук вишу чи коду
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-[#718096] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="uni-search-input"
                type="search"
                value={uniSearchQuery}
                onChange={(e) => setUniSearchQuery(e.target.value)}
                placeholder="Назва, 081, Право..."
                className="w-full h-11 pl-9 pr-3 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0e1726] text-sm text-[#101b2d] dark:text-[#efe7d8] placeholder:text-[#718096] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
              />
            </div>
          </div>
        </div>

        {/* Cities & Favorites row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {UNIVERSITY_CITIES.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => setCityFilter(city)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                  cityFilter === city
                    ? 'border-[#b68a42] bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                    : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fbf5e8] dark:bg-[#0e1726] text-[#526075] dark:text-[#b4bfd0] hover:border-[#d6ad62]'
                }`}
              >
                {city}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setOnlyFavorites((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-colors min-h-[40px] shrink-0 ${
              onlyFavorites
                ? 'border-[#b68a42] bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0e1726] text-[#243044] dark:text-[#efe7d8] hover:border-[#d6ad62]'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-current' : ''}`} />
            <span className="font-mono-num tabular-nums">
              Обрані ({favoriteUniversityIds.length})
            </span>
          </button>
        </div>
      </div>

      {/* Results Summary Line */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs sm:text-sm text-[#526075] dark:text-[#b4bfd0]">
        <p className="font-mono-num tabular-nums">
          Підібрано університетів: <strong className="text-[#101b2d] dark:text-[#fffdf8]">{uniReadinessSummary.total}</strong>
          {' · '}На бюджет: <strong className="text-[#477b62] dark:text-[#6fd1a2]">{uniReadinessSummary.budgetCount}</strong>
          {' · '}На контракт: <strong className="text-[#946b23] dark:text-[#e8c47a]">{uniReadinessSummary.contractCount}</strong>
        </p>

        {activeTopProfessionIds.length > 0 && effectiveUniProfessionFilter === 'recommended' && (
          <span>Відфільтровано за твоїм результатом профорієнтації</span>
        )}
      </div>

      {/* Universities Cards */}
      {rankedUniversities.length === 0 ? (
        <div className="rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-8 text-center space-y-3 vh-shadow">
          <p className="font-display text-xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
            За цими фільтрами університетів не знайдено
          </p>
          <p className="text-sm text-[#526075] dark:text-[#b4bfd0] max-w-lg mx-auto">
            Спробуй змінити місто, вибрати «Усі варіанти (бюджет + контракт)» або розширити пошук на всі спеціальності.
          </p>
          <button
            type="button"
            onClick={() => {
              setCityFilter('Усі міста');
              setReadinessFilter('all');
              setOnlyFavorites(false);
              setUniSearchQuery('');
              setUniProfessionFilter('all');
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-xs font-bold min-h-[42px]"
          >
            Скинути фільтри
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {rankedUniversities.map(({ university, displayedPrograms, matchesTopCareerCount }) => {
            const isFav = favoriteUniversityIds.includes(university.id);

            return (
              <article
                key={university.id}
                className="rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-5 sm:p-6 flex flex-col justify-between gap-5 vh-shadow"
              >
                <div className="space-y-4">
                  {/* Top Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#82632c] dark:text-[#d6ad62]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {university.city}
                        </span>
                        {matchesTopCareerCount > 0 && (
                          <>
                            <span>·</span>
                            <span className="text-[#477b62] dark:text-[#6fd1a2] font-bold">
                              Збіг із твоїм профілем
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="font-display text-lg sm:text-xl font-bold text-[#101b2d] dark:text-[#fffdf8] leading-snug">
                        {university.name}
                      </h3>

                      <p className="text-xs sm:text-sm text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                        {university.tagline}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleFavoriteUniversity(university.id)}
                      aria-label={isFav ? 'Прибрати з обраних' : 'Зберегти університет'}
                      title={isFav ? 'Збережено в профілі' : 'Додати в обрані виші'}
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                        isFav
                          ? 'border-[#b68a42] bg-[#fbf5e8] dark:bg-[#1e2f4a] text-[#946b23] dark:text-[#d6ad62]'
                          : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0e1726] text-[#718096] hover:border-[#d6ad62] hover:text-[#101b2d] dark:hover:text-[#efe7d8]'
                      }`}
                    >
                      <Bookmark className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {/* University Highlights */}
                  <ul className="space-y-1 text-xs text-[#243044] dark:text-[#e5dec9]">
                    {university.highlights.slice(0, 2).map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="text-[#b68a42] font-bold">•</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Matching Specialty Programs */}
                  <div className="space-y-2.5 pt-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#82632c] dark:text-[#d6ad62]">
                      Відповідні спеціальності ({displayedPrograms.length})
                    </p>

                    <div className="space-y-2.5">
                      {displayedPrograms.map((prog) => {
                        const budgetDiff = simulatedNmtScore - prog.budgetMin;
                        const contractDiff = simulatedNmtScore - prog.contractMin;
                        const isCareerTop = activeTopProfessionIds.includes(prog.professionId);

                        return (
                          <div
                            key={`${university.id}-${prog.specialtyCode}-${prog.professionId}`}
                            className={`rounded-xl border p-3.5 space-y-2 ${
                              isCareerTop
                                ? 'border-[#d6ad62]/80 bg-[#fbf5e8]/80 dark:bg-[#192840]'
                                : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f7f1e5]/60 dark:bg-[#0e1726]'
                            }`}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="space-y-0.5">
                                <p className="text-sm font-bold text-[#101b2d] dark:text-[#fffdf8]">
                                  <span className="font-mono-num tabular-nums text-[#82632c] dark:text-[#d6ad62] mr-1.5">
                                    {prog.specialtyCode}
                                  </span>
                                  {prog.specialtyName}
                                </p>
                                <p className="text-[11px] text-[#718096] dark:text-[#b4bfd0]">
                                  Професія: {getProfessionTitle(prog.professionId)}
                                </p>
                              </div>

                              <div className="text-right text-[11px] font-mono-num tabular-nums shrink-0">
                                <p className="font-bold text-[#101b2d] dark:text-[#fffdf8]">
                                  Бюджет ~{prog.budgetMin}
                                </p>
                                <p className="text-[#718096] dark:text-[#b4bfd0]">
                                  Контракт ~{prog.contractMin}
                                </p>
                              </div>
                            </div>

                            <p className="text-xs text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                              {prog.note}
                            </p>

                            {/* Explicit icon + text readiness indicator */}
                            <div className="pt-1 flex items-center gap-1.5 text-xs font-semibold">
                              {budgetDiff >= 0 ? (
                                <>
                                  <CheckCircle2 className="w-4 h-4 text-[#477b62] dark:text-[#6fd1a2] shrink-0" />
                                  <span className="text-[#35644e] dark:text-[#6fd1a2]">
                                    Орієнтир бюджету досягнуто (+<span className="font-mono-num tabular-nums">{budgetDiff}</span> б.)
                                  </span>
                                </>
                              ) : contractDiff >= 0 ? (
                                <>
                                  <TrendingUp className="w-4 h-4 text-[#946b23] dark:text-[#e8c47a] shrink-0" />
                                  <span className="text-[#82632c] dark:text-[#e8c47a]">
                                    Шанс на контракт · до бюджету +<span className="font-mono-num tabular-nums">{Math.abs(budgetDiff)}</span> б.
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Target className="w-4 h-4 text-[#9e3b33] dark:text-[#f08c84] shrink-0" />
                                  <span className="text-[#9e3b33] dark:text-[#f08c84]">
                                    До контракту +<span className="font-mono-num tabular-nums">{Math.abs(contractDiff)}</span> б. · до бюджету +<span className="font-mono-num tabular-nums">{Math.abs(budgetDiff)}</span> б.
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="pt-3 border-t border-[#e9e1d3] dark:border-[#2a3b58] flex flex-wrap items-center justify-between gap-2.5">
                  <a
                    href={university.vstupUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0e1726] text-xs font-semibold text-[#101b2d] dark:text-[#efe7d8] hover:border-[#d6ad62] min-h-[42px]"
                  >
                    <span>Вступна кампанія</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      const programsText = displayedPrograms
                        .map((p) => `${p.specialtyCode} «${p.specialtyName}» (орієнтир бюджету ~${p.budgetMin})`)
                        .join(', ');
                      onAskAi(
                        `Мій орієнтовний бал НМТ зараз ${simulatedNmtScore} із 200${
                          activeTopDimension
                            ? `, а профорієнтаційний профіль — «${DIMENSION_INFO[activeTopDimension].title}»`
                            : ''
                        }. Оціни мої шанси на вступ до «${university.name}» (${university.city}) на спеціальності: ${programsText}. Які вагові коефіцієнти НМТ там важливі та на що звернути увагу?`,
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-xs font-bold hover:brightness-110 transition-all min-h-[42px]"
                  >
                    <Sparkles className="w-3.5 h-3.5 shrink-0" />
                    <span>Запитати ШІ про вступ</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );

  return (
    <div className="space-y-8">
      {/* Header & Mode Switcher */}
      <section className="rounded-[24px] vh-hero-gradient text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 vh-shadow">
        <div className="space-y-3 max-w-2xl">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#d6ad62]">
            Свідомий вибір майбутнього · 12 професій · 14 вишів
          </p>
          <h1 className="font-display text-2xl sm:text-[36px] font-bold leading-[1.15] text-white">
            Профорієнтація та вибір університету
          </h1>
          <p className="text-sm sm:text-[15px] text-[#d3dbe6] leading-relaxed">
            Дізнайся, які професії розкривають твої сильні сторони, пройди тест на профорієнтацію — та підбери український університет на основі результатів твоїх тестів НМТ і кар’єрного профілю.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setSelectedProfessionId(null);
              setActiveMode('test');
            }}
            className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold transition-all min-h-[46px] whitespace-nowrap ${
              activeMode === 'test'
                ? 'bg-[#d6ad62] text-[#101b2d]'
                : 'border border-white/25 bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            <Compass className="w-4 h-4 shrink-0" />
            <span>{savedCareerResult ? 'Мій результат / Тест' : 'Тест на професію'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedProfessionId(null);
              setActiveMode('universities');
            }}
            className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold transition-all min-h-[46px] whitespace-nowrap ${
              activeMode === 'universities'
                ? 'bg-[#d6ad62] text-[#101b2d]'
                : 'border border-white/25 bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span>Вибір університету</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedProfessionId(null);
              setActiveMode('catalog');
            }}
            className={`inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border text-sm font-semibold transition-all min-h-[46px] whitespace-nowrap ${
              activeMode === 'catalog'
                ? 'border-[#d6ad62] bg-white/15 text-[#d6ad62]'
                : 'border-white/25 bg-white/10 text-white hover:bg-white/15'
            }`}
          >
            <Briefcase className="w-4 h-4 shrink-0" />
            <span>Професії ({PROFESSIONS.length})</span>
          </button>
        </div>
      </section>

      <div key={selectedProfession?.id ?? activeMode} className="vh-panel-open">
        {selectedProfession ? (
          renderProfessionDetail(selectedProfession)
        ) : activeMode === 'universities' ? (
          renderUniversitySelector()
        ) : activeMode === 'test' ? (
        <section className="space-y-6">
          {showLiveResult && liveEvaluation ? (
            <div className="space-y-6">
              {/* Career Test Result Summary */}
              <div className="rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 sm:p-8 space-y-6 vh-shadow">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#e9e1d3] dark:border-[#2a3b58] pb-5">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#82632c] dark:text-[#d6ad62]">
                      Твій провідний профіль
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
                      {DIMENSION_INFO[liveEvaluation.topDimension].title}
                    </h2>
                    <p className="text-sm text-[#82632c] dark:text-[#d6ad62] font-semibold">
                      {DIMENSION_INFO[liveEvaluation.topDimension].subtitle}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setUniProfessionFilter('recommended');
                        setActiveMode('universities');
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#d6ad62] text-[#101b2d] text-sm font-bold hover:brightness-105 min-h-[44px]"
                    >
                      <Building2 className="w-4 h-4 shrink-0" />
                      <span>Підібрати університет</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleRestartTest}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#f1eadc] dark:bg-[#1e2f4a] text-sm font-semibold text-[#101b2d] dark:text-[#efe7d8] hover:brightness-95 min-h-[44px]"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Пройти заново</span>
                    </button>
                  </div>
                </div>

                <p className="text-sm sm:text-base text-[#243044] dark:text-[#e5dec9] leading-relaxed max-w-3xl">
                  {DIMENSION_INFO[liveEvaluation.topDimension].summary}
                </p>

                {/* 6 Dimension Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {(Object.keys(DIMENSION_INFO) as CareerDimension[]).map((dim) => {
                    const val = liveEvaluation.scores[dim] ?? 0;
                    const maxPossible = 14;
                    const pct = Math.min(100, Math.round((val / maxPossible) * 100));
                    return (
                      <div
                        key={dim}
                        className="rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fbf5e8]/60 dark:bg-[#0e1726] p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                          <span className="text-[#101b2d] dark:text-[#fffdf8] truncate">
                            {DIMENSION_INFO[dim].title}
                          </span>
                          <span className="font-mono-num text-[#82632c] dark:text-[#d6ad62] tabular-nums">
                            {val} б.
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#eee8dc] dark:bg-[#1c2c44] overflow-hidden">
                          <div
                            className="h-full vh-gold-bar transition-all duration-300"
                            style={{ width: `${Math.max(8, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Top 3 Recommended Professions */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <h3 className="font-display text-2xl font-bold text-[#101b2d] dark:text-[#fffdf8]">
                    Твої топ-3 професії за сумісністю
                  </h3>

                  <button
                    type="button"
                    onClick={() => {
                      setUniProfessionFilter('recommended');
                      setActiveMode('universities');
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#82632c] dark:text-[#d6ad62] hover:underline"
                  >
                    <span>Переглянути виші для цих професій</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {liveEvaluation.rankedProfessions.slice(0, 3).map(({ profession, matchPercent }, idx) => (
                    <div
                      key={profession.id}
                      className="rounded-[20px] border border-[#d6ad62]/70 bg-[#fffdf8] dark:bg-[#131f33] p-5 flex flex-col justify-between gap-4 vh-shadow"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#82632c] dark:text-[#d6ad62]">
                          <span>#{idx + 1} · {profession.category}</span>
                          <span className="font-mono-num tabular-nums">{matchPercent}% збіг</span>
                        </div>
                        <h4 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] leading-snug">
                          {profession.title}
                        </h4>
                        <p className="text-sm text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                          {profession.shortTagline}
                        </p>
                        <p className="text-xs text-[#718096] dark:text-[#b4bfd0]">
                          Підходить: {profession.suitedFor[0]}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={() => setSelectedProfessionId(profession.id)}
                          className="w-full inline-flex items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-[#101b2d] dark:bg-[#d6ad62] text-white dark:text-[#101b2d] text-xs font-bold hover:brightness-110 transition-all min-h-[42px]"
                        >
                          <span>Детальніше про обов’язки</span>
                          <ArrowRight className="w-4 h-4 shrink-0" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenUniversitiesForProfession(profession.id)}
                          className="w-full inline-flex items-center justify-between gap-2 px-4 py-2 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fbf5e8] dark:bg-[#0e1726] text-xs font-semibold text-[#101b2d] dark:text-[#efe7d8] hover:border-[#d6ad62] transition-all min-h-[40px]"
                        >
                          <span>Підібрати виші</span>
                          <Building2 className="w-3.5 h-3.5 shrink-0" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            /* Active Question Runner */
            <div className="rounded-[22px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-6 sm:p-8 max-w-3xl mx-auto space-y-6 vh-shadow">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#82632c] dark:text-[#d6ad62]">
                  <span>Тест на профорієнтацію</span>
                  <span className="font-mono-num tabular-nums">
                    Запитання {currentQuestionIdx + 1} з {CAREER_QUESTIONS.length}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#eee8dc] dark:bg-[#1c2c44] overflow-hidden">
                  <div
                    className="h-full vh-gold-bar transition-all duration-300"
                    style={{
                      width: `${Math.round(
                        ((currentQuestionIdx + 1) / CAREER_QUESTIONS.length) * 100,
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#101b2d] dark:text-[#fffdf8] leading-snug">
                {currentQuestion.prompt}
              </h2>

              <div className="space-y-2.5">
                {currentQuestion.options.map((opt, idx) => {
                  const isChosen = answers[currentQuestion.id] === idx;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => handleSelectOption(idx)}
                      className={`w-full text-left px-4 py-3.5 rounded-xl border text-sm sm:text-[15px] font-medium transition-all min-h-[52px] flex items-center justify-between gap-3 ${
                        isChosen
                          ? 'border-[#b68a42] bg-[#fbf5e8] dark:bg-[#1e2f4a] text-[#101b2d] dark:text-[#d6ad62] font-semibold'
                          : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-white dark:bg-[#0e1726] text-[#243044] dark:text-[#e5dec9] hover:border-[#d6ad62]'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <ArrowRight className="w-4 h-4 shrink-0 text-[#82632c] dark:text-[#d6ad62]" />
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#e9e1d3] dark:border-[#2a3b58]">
                <button
                  type="button"
                  disabled={currentQuestionIdx === 0}
                  onClick={() => setCurrentQuestionIdx((prev) => Math.max(0, prev - 1))}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] text-xs font-semibold text-[#526075] dark:text-[#b4bfd0] disabled:opacity-40 min-h-[40px]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Назад</span>
                </button>
                <span className="text-xs text-[#718096] dark:text-[#b4bfd0] tabular-nums">
                  Відповідей: {answeredCount}/{CAREER_QUESTIONS.length}
                </span>
              </div>
            </div>
          )}
        </section>
      ) : (
        /* Profession Directory */
        <section className="space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {CAREER_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 min-h-[40px] ${
                    categoryFilter === cat
                      ? 'border-[#b68a42] bg-[#101b2d] dark:bg-[#d6ad62] text-[#d6ad62] dark:text-[#101b2d]'
                      : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-[#526075] dark:text-[#b4bfd0] hover:border-[#d6ad62]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Пошук професії чи предмета..."
                className="w-full h-11 pl-10 pr-4 rounded-xl border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] text-sm text-[#243044] dark:text-[#efe7d8] placeholder:text-[#718096] focus:outline-none focus:ring-2 focus:ring-[#d6ad62]"
              />
            </div>
          </div>

          {filteredProfessions.length === 0 ? (
            <div className="rounded-[18px] border border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33] p-8 text-center space-y-2 vh-shadow">
              <p className="text-base font-semibold text-[#101b2d] dark:text-[#fffdf8]">
                За вашим запитом професій не знайдено
              </p>
              <p className="text-sm text-[#718096] dark:text-[#b4bfd0]">
                Спробуйте іншу категорію або очистіть рядок пошуку.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredProfessions.map((prof) => {
                const isRecommended =
                  savedCareerResult?.topProfessionIds.includes(prof.id) ?? false;
                return (
                  <article
                    key={prof.id}
                    className={`rounded-[18px] border p-5 flex flex-col justify-between gap-4 vh-shadow ${
                      isRecommended
                        ? 'border-[#d6ad62] bg-[#fbf5e8] dark:bg-[#1b283d]'
                        : 'border-[#e9e1d3] dark:border-[#2a3b58] bg-[#fffdf8] dark:bg-[#131f33]'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#82632c] dark:text-[#d6ad62]">
                        <span>{prof.category}</span>
                        {isRecommended && <span>Рекомендовано тестом</span>}
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#101b2d] dark:text-[#fffdf8] leading-snug">
                        {prof.title}
                      </h3>
                      <p className="text-sm text-[#526075] dark:text-[#b4bfd0] leading-relaxed">
                        {prof.shortTagline}
                      </p>

                      <div className="pt-2 space-y-1.5 text-xs text-[#243044] dark:text-[#e5dec9]">
                        <p>
                          <strong className="text-[#101b2d] dark:text-[#fffdf8]">Обов’язки:</strong>{' '}
                          {prof.responsibilities[0]}
                        </p>
                        <p>
                          <strong className="text-[#101b2d] dark:text-[#fffdf8]">Кому підходить:</strong>{' '}
                          {prof.suitedFor[0]}
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#e9e1d3] dark:border-[#2a3b58] flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenUniversitiesForProfession(prof.id)}
                        className="text-[11px] font-semibold text-[#82632c] dark:text-[#d6ad62] hover:underline truncate text-left"
                      >
                        Дивитись виші →
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedProfessionId(prof.id)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#101b2d] dark:text-[#d6ad62] hover:underline whitespace-nowrap shrink-0 min-h-[36px]"
                      >
                        <span>Детальніше</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
      </div>
    </div>
  );
};
