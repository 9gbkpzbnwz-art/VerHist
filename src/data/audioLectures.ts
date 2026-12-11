import type { LessonRecord } from '../types';

export interface AudioLectureChapter {
  id: string;
  index: number;
  title: string;
  spokenText: string;
  wordCount: number;
  estimatedSeconds: number;
}

export function normalizeUkrainianForSpeech(raw: string): string {
  return raw
    .replace(/«|»|„|“|”/g, '"')
    .replace(/\s*—\s*/g, ', ')
    .replace(/\s*–\s*/g, ' — ')
    .replace(/(\d+)\s*тис\.\s*до\s*н\.\s*е\./gi, '$1 тисячоліття до нашої ери')
    .replace(/(\d+)\s*тис\.\s*р\.\s*тому/gi, '$1 тисяч років тому')
    .replace(/(\d+)\s*млн\s*р\.\s*тому/gi, '$1 мільйон років тому')
    .replace(/\bдо\s*н\.\s*е\./gi, 'до нашої ери')
    .replace(/\bн\.\s*е\./gi, 'нашої ери')
    .replace(/\bст\./gi, 'століття')
    .replace(/\bрр\./gi, 'роки')
    .replace(/\bр\./gi, 'рік')
    .replace(/\bм\./gi, 'місто')
    .replace(/\bс\./gi, 'село')
    .replace(/\bбл\./gi, 'близько')
    .replace(/\bт\.\s*д\./gi, 'і так далі')
    .replace(/\bін\./gi, 'інші')
    .replace(/~/g, 'приблизно ')
    .replace(/\s+/g, ' ')
    .trim();
}

function estimateSpeechSeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  // ~130 words per minute in deliberate Ukrainian lecture pacing
  return Math.max(12, Math.round((words / 130) * 60));
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function buildAudioLectureChapters(lesson: LessonRecord): AudioLectureChapter[] {
  const chapters: Array<{ id: string; title: string; rawText: string }> = [];

  const label =
    lesson.kind === 'topic'
      ? `Тема ${lesson.number}. ${lesson.title}`
      : `Історичний огляд ${lesson.number}. ${lesson.title}`;

  // Chapter 1: Introduction + Section 1
  const firstSection = lesson.sections[0];
  const introParts: string[] = [
    `Вітаю! Це аудіолекція VerHist. ${label}. Хронологічні межі: ${lesson.timeframe}.`,
    lesson.summaryLead,
  ];
  if (firstSection) {
    introParts.push(`Розділ перший: ${firstSection.title}.`);
    introParts.push(firstSection.points.join(' '));
    if (firstSection.highlight) {
      introParts.push(`Зверніть особливу увагу: ${firstSection.highlight}`);
    }
  }
  chapters.push({
    id: `${lesson.id}-ch-1`,
    title: firstSection ? `Вступ та ${firstSection.title}` : 'Вступ і головна суть теми',
    rawText: introParts.join(' '),
  });

  // Middle chapters: remaining structured sections (up to all sections)
  lesson.sections.slice(1).forEach((section, idx) => {
    const parts: string[] = [
      `Наступний блок теми: ${section.title}.`,
      section.points.join(' '),
    ];
    if (section.highlight) {
      parts.push(`Важливий акцент для запам’ятовування: ${section.highlight}`);
    }
    chapters.push({
      id: `${lesson.id}-ch-sec-${idx + 2}`,
      title: section.title,
      rawText: parts.join(' '),
    });
  });

  // Dates & Figures chapter
  if (lesson.dates.length > 0 || lesson.figures.length > 0) {
    const dfParts: string[] = ['Тепер закріпимо ключові дати та історичних діячів цієї теми.'];
    if (lesson.dates.length > 0) {
      dfParts.push('Обов’язкові хронологічні орієнтири:');
      for (const d of lesson.dates) {
        dfParts.push(`${d.date}: ${d.event}.`);
      }
    }
    if (lesson.figures.length > 0) {
      dfParts.push('Головні постаті, яких важливо впізнавати на НМТ:');
      for (const f of lesson.figures) {
        dfParts.push(`${f.name}, ${f.role}. ${f.achievement}`);
      }
    }
    chapters.push({
      id: `${lesson.id}-ch-dates-figures`,
      title: 'Ключові дати та історичні постаті',
      rawText: dfParts.join(' '),
    });
  }

  // Terms & NMT Tip chapter
  const nmtParts: string[] = ['І на завершення — головні терміни та лайфхаки для НМТ.'];
  if (lesson.terms.length > 0) {
    for (const t of lesson.terms) {
      nmtParts.push(`${t.term} — це ${t.definition.charAt(0).toLowerCase()}${t.definition.slice(1)}`);
    }
  }
  if (lesson.nmtTip) {
    nmtParts.push(`Порада для тесту НМТ: ${lesson.nmtTip}`);
  }
  nmtParts.push(
    `Чудова робота! Щоб закріпити тему «${lesson.title}», радимо одразу пройти тест із 24 запитань у цьому уроці.`,
  );
  chapters.push({
    id: `${lesson.id}-ch-nmt-summary`,
    title: 'Терміни та пастки НМТ',
    rawText: nmtParts.join(' '),
  });

  return chapters.map((ch, index) => {
    const spokenText = normalizeUkrainianForSpeech(ch.rawText);
    return {
      id: ch.id,
      index,
      title: ch.title,
      spokenText,
      wordCount: countWords(spokenText),
      estimatedSeconds: estimateSpeechSeconds(spokenText),
    };
  });
}

export function formatLectureDuration(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
