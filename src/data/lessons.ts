import { TOPICS_1_10 } from './topics_1_10';
import { TOPICS_11_20 } from './topics_11_20';
import { TOPICS_21_26 } from './topics_21_26';
import { TOPICS_27_32 } from './topics_27_32';
import { OVERVIEWS } from './overviews';
import type { LessonRecord } from '../types';

export const ALL_TOPICS: LessonRecord[] = [
  ...TOPICS_1_10,
  ...TOPICS_11_20,
  ...TOPICS_21_26,
  ...TOPICS_27_32,
];

export const ALL_OVERVIEWS: LessonRecord[] = OVERVIEWS;

export const ALL_LESSONS: LessonRecord[] = [...ALL_TOPICS, ...ALL_OVERVIEWS];

export function getLessonById(id: string): LessonRecord | undefined {
  return ALL_LESSONS.find((lesson) => lesson.id === id);
}
