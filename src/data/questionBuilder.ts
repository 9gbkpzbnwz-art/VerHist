import { ALL_LESSONS } from './lessons';
import type { LessonRecord, QuestionFormat, QuizQuestion } from '../types';

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createSeededRng(seedStr: string) {
  let state = hashString(seedStr) || 123456789;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(arr: T[], rng: () => number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function shuffleDynamic<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shuffleQuestionOptions(q: QuizQuestion, rng: () => number): QuizQuestion {
  if (q.format === 'правда/міф') {
    return q;
  }
  const indexed = q.options.map((text, idx) => ({
    text,
    isCorrect: idx === q.correctIndex,
  }));
  const shuffled = seededShuffle(indexed, rng);
  return {
    ...q,
    options: shuffled.map((item) => item.text),
    correctIndex: shuffled.findIndex((item) => item.isCorrect),
  };
}

export function reshuffleQuestionOptionsDynamic(q: QuizQuestion): QuizQuestion {
  if (q.format === 'правда/міф') {
    return q;
  }
  const indexed = q.options.map((text, idx) => ({
    text,
    isCorrect: idx === q.correctIndex,
  }));
  const shuffled = shuffleDynamic(indexed);
  return {
    ...q,
    options: shuffled.map((item) => item.text),
    correctIndex: shuffled.findIndex((item) => item.isCorrect),
  };
}

const UK_LETTERS = ['А', 'Б', 'В', 'Г'] as const;

function buildChronologySequenceQuestion(
  lesson: LessonRecord,
  orderedEvents: [string, string, string, string],
  prompt: string,
  explanation: string,
  idx: number,
  rng: () => number,
): QuizQuestion {
  const labeled = orderedEvents.map((text, i) => ({
    origIdx: i,
    text,
  }));
  const shuffledItems = seededShuffle(labeled, rng);
  const displayLines = shuffledItems.map((item, i) => `${UK_LETTERS[i]}. ${item.text}`);
  const correctSequence = [0, 1, 2, 3]
    .map((targetOrig) => {
      const pos = shuffledItems.findIndex((x) => x.origIdx === targetOrig);
      return UK_LETTERS[pos];
    })
    .join(' → ');

  const distractorPool = new Set<string>();
  let guard = 0;
  while (distractorPool.size < 3 && guard < 40) {
    guard++;
    const perm = seededShuffle(['А', 'Б', 'В', 'Г'], rng).join(' → ');
    if (perm !== correctSequence) {
      distractorPool.add(perm);
    }
  }

  return shuffleQuestionOptions(
    {
      id: `${lesson.id}-chron-seq-${idx}`,
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      eraId: lesson.eraId,
      format: 'хронологія',
      prompt: `${prompt}\n${displayLines.join('\n')}`,
      options: [correctSequence, ...Array.from(distractorPool)],
      correctIndex: 0,
      explanation,
    },
    rng,
  );
}

function buildLessonQuestions(lesson: LessonRecord): QuizQuestion[] {
  const rng = createSeededRng(`verhist-${lesson.id}`);
  const result: QuizQuestion[] = [];

  // Pool of distractors from other lessons (same era first, then all lessons)
  const sameEraLessons = ALL_LESSONS.filter((l) => l.id !== lesson.id && l.eraId === lesson.eraId);
  const otherLessons = ALL_LESSONS.filter((l) => l.id !== lesson.id);

  const eraTerms = [...sameEraLessons, ...otherLessons].flatMap((l) => l.terms);
  const eraFigures = [...sameEraLessons, ...otherLessons].flatMap((l) => l.figures);
  const eraDates = [...sameEraLessons, ...otherLessons].flatMap((l) => l.dates);

  // 1. Primary source context questions ('контекст джерел')
  lesson.sources.forEach((src, i) => {
    result.push(
      shuffleQuestionOptions(
        {
          id: `${lesson.id}-src-${i}`,
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          eraId: lesson.eraId,
          format: 'контекст джерел',
          prompt: src.question,
          sourceQuote: src.quote,
          sourceAttribution: src.attribution,
          options: [...src.options],
          correctIndex: src.correctIndex,
          explanation: src.explanation,
        },
        rng,
      ),
    );
  });

  // 2. True/False myths ('правда/міф')
  lesson.myths.forEach((m, i) => {
    result.push({
      id: `${lesson.id}-myth-${i}`,
      lessonId: lesson.id,
      lessonTitle: lesson.title,
      eraId: lesson.eraId,
      format: 'правда/міф',
      prompt: `Оцініть історичне твердження: «${m.statement}»`,
      options: ['Правда', 'Міф'],
      correctIndex: m.isTrue ? 0 : 1,
      explanation: m.explanation,
    });
  });

  // 3. Odd-one-out ('зайве')
  lesson.oddOnes.forEach((o, i) => {
    result.push(
      shuffleQuestionOptions(
        {
          id: `${lesson.id}-odd-${i}`,
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          eraId: lesson.eraId,
          format: 'зайве',
          prompt: o.prompt,
          options: [...o.options],
          correctIndex: o.correctIndex,
          explanation: o.explanation,
        },
        rng,
      ),
    );
  });

  // 4. Bespoke MCQs ('вибір')
  lesson.mcqs.forEach((m, i) => {
    result.push(
      shuffleQuestionOptions(
        {
          id: `${lesson.id}-mcq-${i}`,
          lessonId: lesson.id,
          lessonTitle: lesson.title,
          eraId: lesson.eraId,
          format: 'вибір',
          prompt: m.prompt,
          options: [...m.options],
          correctIndex: m.correctIndex,
          explanation: m.explanation,
        },
        rng,
      ),
    );
  });

  // 5. Chronology sequences ('хронологія')
  lesson.chronologies.forEach((c, i) => {
    result.push(
      buildChronologySequenceQuestion(lesson, c.orderedEvents, c.prompt, c.explanation, i, rng),
    );
  });

  // 6. Terminology questions ('термінологія') from lesson.terms
  lesson.terms.forEach((t, i) => {
    if (result.length >= 24) return;
    const otherTermDefs = seededShuffle(
      [...lesson.terms.filter((x) => x.term !== t.term), ...eraTerms].map((x) => x.definition),
      rng,
    ).filter((def, idx, arr) => def !== t.definition && arr.indexOf(def) === idx);

    const otherTermNames = seededShuffle(
      [...lesson.terms.filter((x) => x.term !== t.term), ...eraTerms].map((x) => x.term),
      rng,
    ).filter((name, idx, arr) => name !== t.term && arr.indexOf(name) === idx);

    if (i % 2 === 0 && otherTermDefs.length >= 3) {
      result.push(
        shuffleQuestionOptions(
          {
            id: `${lesson.id}-term-def-${i}`,
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            eraId: lesson.eraId,
            format: 'термінологія',
            prompt: `Що означає історичний термін «${t.term}»?`,
            options: [t.definition, otherTermDefs[0], otherTermDefs[1], otherTermDefs[2]],
            correctIndex: 0,
            explanation: `«${t.term}» — ${t.definition}`,
          },
          rng,
        ),
      );
    } else if (otherTermNames.length >= 3) {
      result.push(
        shuffleQuestionOptions(
          {
            id: `${lesson.id}-term-name-${i}`,
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            eraId: lesson.eraId,
            format: 'термінологія',
            prompt: `Якому поняттю відповідає визначення: «${t.definition}»?`,
            options: [t.term, otherTermNames[0], otherTermNames[1], otherTermNames[2]],
            correctIndex: 0,
            explanation: `Правильне поняття — «${t.term}»: ${t.definition}`,
          },
          rng,
        ),
      );
    }
  });

  // 7. Figures questions ('постаті') from lesson.figures
  lesson.figures.forEach((f, i) => {
    if (result.length >= 24) return;
    const otherAchievements = seededShuffle(
      [...lesson.figures.filter((x) => x.name !== f.name), ...eraFigures].map((x) => x.achievement),
      rng,
    ).filter((a, idx, arr) => a !== f.achievement && arr.indexOf(a) === idx);

    const otherNames = seededShuffle(
      [...lesson.figures.filter((x) => x.name !== f.name), ...eraFigures].map((x) => x.name),
      rng,
    ).filter((n, idx, arr) => n !== f.name && arr.indexOf(n) === idx);

    if (i % 2 === 0 && otherNames.length >= 3) {
      result.push(
        shuffleQuestionOptions(
          {
            id: `${lesson.id}-fig-who-${i}`,
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            eraId: lesson.eraId,
            format: 'постаті',
            prompt: `Який історичний діяч (${f.role}) увійшов в історію завдяки такій діяльності: «${f.achievement}»?`,
            options: [f.name, otherNames[0], otherNames[1], otherNames[2]],
            correctIndex: 0,
            explanation: `${f.name} (${f.role}) — ${f.achievement}`,
          },
          rng,
        ),
      );
    } else if (otherAchievements.length >= 3) {
      result.push(
        shuffleQuestionOptions(
          {
            id: `${lesson.id}-fig-ach-${i}`,
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            eraId: lesson.eraId,
            format: 'постаті',
            prompt: `Яке досягнення або факт біографії пов’язане з постаттю: ${f.name} (${f.role})?`,
            options: [f.achievement, otherAchievements[0], otherAchievements[1], otherAchievements[2]],
            correctIndex: 0,
            explanation: `${f.name}: ${f.achievement}`,
          },
          rng,
        ),
      );
    }
  });

  // 8. Date / chronology & selection questions from lesson.dates until we reach exactly 24
  lesson.dates.forEach((d, i) => {
    if (result.length >= 24) return;
    const otherEvents = seededShuffle(
      [...lesson.dates.filter((x) => x.date !== d.date), ...eraDates].map((x) => x.event),
      rng,
    ).filter((e, idx, arr) => e !== d.event && arr.indexOf(e) === idx);

    const otherDateStrings = seededShuffle(
      [...lesson.dates.filter((x) => x.date !== d.date), ...eraDates].map((x) => x.date),
      rng,
    ).filter((dt, idx, arr) => dt !== d.date && arr.indexOf(dt) === idx);

    if (i % 2 === 0 && otherDateStrings.length >= 3) {
      result.push(
        shuffleQuestionOptions(
          {
            id: `${lesson.id}-date-when-${i}`,
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            eraId: lesson.eraId,
            format: 'хронологія',
            prompt: `Коли відбулася подія: «${d.event}»?`,
            options: [d.date, otherDateStrings[0], otherDateStrings[1], otherDateStrings[2]],
            correctIndex: 0,
            explanation: `Дата події «${d.event}» — ${d.date}.`,
          },
          rng,
        ),
      );
    } else if (otherEvents.length >= 3) {
      result.push(
        shuffleQuestionOptions(
          {
            id: `${lesson.id}-date-what-${i}`,
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            eraId: lesson.eraId,
            format: 'вибір',
            prompt: `Яка історична подія відбулася у ${d.date}?`,
            options: [d.event, otherEvents[0], otherEvents[1], otherEvents[2]],
            correctIndex: 0,
            explanation: `У ${d.date} відбулася така подія: ${d.event}.`,
          },
          rng,
        ),
      );
    }
  });

  // 9. Fill any remaining slots up to 24 using extra combinations from terms, figures, dates & sections
  let extraIdx = 0;
  while (result.length < 24 && extraIdx < 20) {
    const mode = extraIdx % 4;
    if (mode === 0 && lesson.terms.length > 0) {
      const t = lesson.terms[extraIdx % lesson.terms.length];
      const otherTermNames = seededShuffle(
        [...lesson.terms.filter((x) => x.term !== t.term), ...eraTerms].map((x) => x.term),
        rng,
      ).filter((n, idx, arr) => n !== t.term && arr.indexOf(n) === idx);
      if (otherTermNames.length >= 3) {
        result.push(
          shuffleQuestionOptions(
            {
              id: `${lesson.id}-extra-term-${extraIdx}`,
              lessonId: lesson.id,
              lessonTitle: lesson.title,
              eraId: lesson.eraId,
              format: 'термінологія',
              prompt: `Оберіть термін, зміст якого розкрито так: «${t.definition}»`,
              options: [t.term, otherTermNames[0], otherTermNames[1], otherTermNames[2]],
              correctIndex: 0,
              explanation: `Це визначення належить до терміна «${t.term}».`,
            },
            rng,
          ),
        );
      }
    } else if (mode === 1 && lesson.figures.length > 0) {
      const f = lesson.figures[extraIdx % lesson.figures.length];
      const otherRoles = seededShuffle(
        [...lesson.figures.filter((x) => x.name !== f.name), ...eraFigures].map((x) => x.role),
        rng,
      ).filter((r, idx, arr) => r !== f.role && arr.indexOf(r) === idx);
      if (otherRoles.length >= 3) {
        result.push(
          shuffleQuestionOptions(
            {
              id: `${lesson.id}-extra-fig-${extraIdx}`,
              lessonId: lesson.id,
              lessonTitle: lesson.title,
              eraId: lesson.eraId,
              format: 'постаті',
              prompt: `Яку посаду чи історичну роль мав(ла) ${f.name}?`,
              options: [f.role, otherRoles[0], otherRoles[1], otherRoles[2]],
              correctIndex: 0,
              explanation: `${f.name} — ${f.role}. ${f.achievement}`,
            },
            rng,
          ),
        );
      }
    } else if (mode === 2 && lesson.dates.length > 0) {
      const d = lesson.dates[extraIdx % lesson.dates.length];
      const otherEvents = seededShuffle(
        [...lesson.dates.filter((x) => x.date !== d.date), ...eraDates].map((x) => x.event),
        rng,
      ).filter((e, idx, arr) => e !== d.event && arr.indexOf(e) === idx);
      if (otherEvents.length >= 3) {
        result.push(
          shuffleQuestionOptions(
            {
              id: `${lesson.id}-extra-date-${extraIdx}`,
              lessonId: lesson.id,
              lessonTitle: lesson.title,
              eraId: lesson.eraId,
              format: 'хронологія',
              prompt: `Яка подія прямо пов’язана з датою «${d.date}»?`,
              options: [d.event, otherEvents[0], otherEvents[1], otherEvents[2]],
              correctIndex: 0,
              explanation: `Саме ${d.date} стало датою події: ${d.event}.`,
            },
            rng,
          ),
        );
      }
    } else if (lesson.sections.length > 0) {
      const sec = lesson.sections[extraIdx % lesson.sections.length];
      const point = sec.points[0];
      const otherPoints = seededShuffle(
        otherLessons.flatMap((l) => l.sections.flatMap((s) => s.points)),
        rng,
      ).filter((p, idx, arr) => p !== point && arr.indexOf(p) === idx);
      if (point && otherPoints.length >= 3) {
        result.push(
          shuffleQuestionOptions(
            {
              id: `${lesson.id}-extra-fact-${extraIdx}`,
              lessonId: lesson.id,
              lessonTitle: lesson.title,
              eraId: lesson.eraId,
              format: 'вибір',
              prompt: `Яке твердження є точним для підтеми «${sec.title}» (${lesson.timeframe})?`,
              options: [point, otherPoints[0], otherPoints[1], otherPoints[2]],
              correctIndex: 0,
              explanation: `Для періоду «${lesson.title}» характерним є таке положення: ${point}`,
            },
            rng,
          ),
        );
      }
    }
    extraIdx++;
  }

  // Order cleanly across formats and cap at exact 24
  return seededShuffle(result.slice(0, 24), rng);
}

const LESSON_QUESTION_CACHE = new Map<string, QuizQuestion[]>();

export function getLessonQuestions(lessonId: string): QuizQuestion[] {
  const cached = LESSON_QUESTION_CACHE.get(lessonId);
  if (cached) {
    return cached;
  }
  const lesson = ALL_LESSONS.find((l) => l.id === lessonId);
  if (!lesson) {
    return [];
  }
  const built = buildLessonQuestions(lesson);
  LESSON_QUESTION_CACHE.set(lessonId, built);
  return built;
}

export function getAllQuestionsPool(): QuizQuestion[] {
  return ALL_LESSONS.flatMap((lesson) => getLessonQuestions(lesson.id));
}

/**
 * Generates a fresh 24-question Diagnostic set every time it is called.
 * Prioritizes questions NOT in `seenIds`, ensures balanced coverage across all 6 eras and formats,
 * and shuffles options dynamically.
 */
export function generateDiagnosticSet(seenIds: string[], count = 24): {
  questions: QuizQuestion[];
  usedIds: string[];
  cycleReset: boolean;
} {
  const pool = getAllQuestionsPool();
  const seenSet = new Set(seenIds);
  let available = pool.filter((q) => !seenSet.has(q.id));
  let cycleReset = false;

  if (available.length < count) {
    available = [...pool];
    cycleReset = true;
  }

  const perEraTarget = Math.max(1, Math.floor(count / 6));
  const picked: QuizQuestion[] = [];
  const pickedIds = new Set<string>();

  for (let era = 1; era <= 6; era++) {
    const eraPool = shuffleDynamic(available.filter((q) => q.eraId === era));
    // Prefer format diversity inside each era
    const seenFormats = new Set<QuestionFormat>();
    for (const q of eraPool) {
      if (picked.filter((x) => x.eraId === era).length >= perEraTarget) break;
      if (!seenFormats.has(q.format)) {
        picked.push(reshuffleQuestionOptionsDynamic(q));
        pickedIds.add(q.id);
        seenFormats.add(q.format);
      }
    }
    for (const q of eraPool) {
      if (picked.filter((x) => x.eraId === era).length >= perEraTarget) break;
      if (!pickedIds.has(q.id)) {
        picked.push(reshuffleQuestionOptionsDynamic(q));
        pickedIds.add(q.id);
      }
    }
  }

  const remaining = shuffleDynamic(available.filter((q) => !pickedIds.has(q.id)));
  for (const q of remaining) {
    if (picked.length >= count) break;
    picked.push(reshuffleQuestionOptionsDynamic(q));
    pickedIds.add(q.id);
  }

  const finalQuestions = shuffleDynamic(picked);
  return {
    questions: finalQuestions,
    usedIds: finalQuestions.map((q) => q.id),
    cycleReset,
  };
}

/**
 * Generates a 32-question Trial NMT exam following realistic era weighting.
 */
export function generateTrialNmtSet(): QuizQuestion[] {
  const pool = getAllQuestionsPool();
  // Realistic 32-question NMT era weights:
  // Era 1 (Давня та Русь): 4, Era 2 (Козацька): 5, Era 3 (XIX ст.): 6,
  // Era 4 (Укр. революція): 5, Era 5 (1921-1945): 6, Era 6 (1945-сьогодення): 6
  const weights: Record<number, number> = {
    1: 4,
    2: 5,
    3: 6,
    4: 5,
    5: 6,
    6: 6,
  };

  const selected: QuizQuestion[] = [];
  const usedIds = new Set<string>();

  for (let era = 1; era <= 6; era++) {
    const target = weights[era];
    const eraQuestions = shuffleDynamic(pool.filter((q) => q.eraId === era));
    const formats = new Set<QuestionFormat>();
    for (const q of eraQuestions) {
      if (selected.filter((x) => x.eraId === era).length >= target) break;
      if (!formats.has(q.format)) {
        selected.push(reshuffleQuestionOptionsDynamic(q));
        usedIds.add(q.id);
        formats.add(q.format);
      }
    }
    for (const q of eraQuestions) {
      if (selected.filter((x) => x.eraId === era).length >= target) break;
      if (!usedIds.has(q.id)) {
        selected.push(reshuffleQuestionOptionsDynamic(q));
        usedIds.add(q.id);
      }
    }
  }

  // Keep chronological progression from Era 1 -> Era 6 like real NMT booklet!
  return selected.sort((a, b) => a.eraId - b.eraId);
}

/**
 * Maps raw score (0..32) to official NMT 100..200 scale (threshold = 5 points -> 100).
 */
export function calculateNmtScore(rawScore: number, total = 32): number {
  const normalized = Math.round((rawScore / total) * 32);
  if (normalized < 5) {
    return 0; // Пороговий бал не складено
  }
  const table: Record<number, number> = {
    5: 100, 6: 106, 7: 112, 8: 117, 9: 122, 10: 127,
    11: 131, 12: 135, 13: 138, 14: 141, 15: 144, 16: 147,
    17: 150, 18: 153, 19: 156, 20: 159, 21: 162, 22: 165,
    23: 168, 24: 171, 25: 174, 26: 178, 27: 181, 28: 185,
    29: 189, 30: 193, 31: 197, 32: 200,
  };
  return table[Math.min(32, Math.max(5, normalized))] ?? 100;
}
