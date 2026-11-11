/**
 * Evidence rules. Pure functions shared by lesson pages, the outline, the record
 * page and the unit tests. Completion is always derived from saved evidence;
 * there is no stored "completed" flag that could be set without it.
 */
import type { Assessment, Item } from './assessment-schema.ts';
import { markNumber } from './answers.ts';
import { countWords } from './wordcount.ts';

export interface ItemState {
  /** Selected option ID for a choice item. */
  choice?: string;
  /** Raw typed values for numeric and fields items, keyed by field ID. */
  values?: Record<string, string>;
  /** Free text for a text item. */
  text?: string;
  /** Ticked self-review or checklist boxes. */
  checks?: Record<string, boolean>;
  /** True once the current choice or numbers have been submitted for checking. */
  submitted?: boolean;
  attempts?: number;
  hints?: number;
  savedAt?: string;
}

export interface LessonState {
  viewedAt?: string;
  startedAt?: string;
  completedAt?: string;
  /** Cache of the derived result, refreshed whenever evidence changes. */
  complete?: boolean;
  items: Record<string, ItemState>;
}

export interface CourseState {
  v: 1;
  courseVersion: string;
  createdAt: string;
  updatedAt: string;
  lessons: Record<string, LessonState>;
  /** Rubric self-ratings 0–3 by dimension ID; shared by lessons 18 and 20. */
  rubric: Record<string, number>;
  record?: { id: string; issuedAt: string; courseVersion: string };
  /** Optional name for the printed record. Never leaves this browser. */
  learnerName?: string;
}

export type LessonStatus = 'new' | 'viewed' | 'started' | 'completed';

export const RUBRIC_MINIMUM = 2;

export function emptyState(courseVersion: string, now = new Date().toISOString()): CourseState {
  return { v: 1, courseVersion, createdAt: now, updatedAt: now, lessons: {}, rubric: {} };
}

const filled = (value: string | undefined): boolean => typeof value === 'string' && value.trim() !== '';

export function itemSatisfied(item: Item, state: ItemState | undefined, course: CourseState): boolean {
  const st = state ?? {};
  switch (item.type) {
    case 'choice': {
      if (!st.submitted || !st.choice) return false;
      const option = item.options.find((o) => o.id === st.choice);
      if (!option) return false;
      return item.graded ? option.correct === true : true;
    }
    case 'numeric':
      return (
        st.submitted === true &&
        item.fields.every((f) => markNumber(st.values?.[f.id] ?? '', f, item.format).status === 'correct')
      );
    case 'text': {
      const words = countWords(st.text ?? '');
      if (words < Math.max(item.minWords, 1)) return false;
      if (item.maxWords !== undefined && words > item.maxWords) return false;
      return item.selfChecks.every((c) => st.checks?.[c.id] === true);
    }
    case 'fields':
      return item.fields.every((f) => filled(st.values?.[f.id]));
    case 'checklist':
      return item.checks.every((c) => st.checks?.[c.id] === true);
    case 'rubric':
      return item.dimensions.every((d) => {
        const rating = course.rubric[d.id];
        if (typeof rating !== 'number') return false;
        return d.required ? rating >= RUBRIC_MINIMUM : true;
      });
    case 'recall':
    case 'reveal':
      return true;
  }
}

export function hasContent(state: ItemState | undefined): boolean {
  if (!state) return false;
  return (
    filled(state.choice) ||
    filled(state.text) ||
    Object.values(state.values ?? {}).some(filled) ||
    Object.values(state.checks ?? {}).some(Boolean)
  );
}

export function outstandingItems(assessment: Assessment, course: CourseState): Item[] {
  const lesson = course.lessons[assessment.lessonId];
  return assessment.items.filter((item) => item.required && !itemSatisfied(item, lesson?.items[item.id], course));
}

export function lessonSatisfied(assessment: Assessment, course: CourseState): boolean {
  return outstandingItems(assessment, course).length === 0;
}

export function lessonStatus(assessment: Assessment, course: CourseState): LessonStatus {
  const lesson = course.lessons[assessment.lessonId];
  if (!lesson) return 'new';
  if (lessonSatisfied(assessment, course)) return 'completed';
  const usesRubric = assessment.items.some(
    (item) => item.type === 'rubric' && item.dimensions.some((d) => typeof course.rubric[d.id] === 'number'),
  );
  if (usesRubric || Object.values(lesson.items).some(hasContent)) return 'started';
  return lesson.viewedAt ? 'viewed' : 'new';
}

/** Status from the cached flags only, for pages that do not load the rules. */
export function cachedStatus(lesson: LessonState | undefined): LessonStatus {
  if (!lesson) return 'new';
  if (lesson.complete) return 'completed';
  if (lesson.startedAt) return 'started';
  return lesson.viewedAt ? 'viewed' : 'new';
}

export interface CourseResult {
  statuses: Record<string, LessonStatus>;
  completed: number;
  total: number;
  outstanding: { lessonId: string; items: Item[] }[];
  rubricBelowMinimum: string[];
  complete: boolean;
}

/** Re-evaluate every lesson rule and the four rubric minima. */
export function evaluateCourse(assessments: Assessment[], rubricDimensions: string[], course: CourseState): CourseResult {
  const statuses: Record<string, LessonStatus> = {};
  const outstanding: CourseResult['outstanding'] = [];
  for (const assessment of assessments) {
    statuses[assessment.lessonId] = lessonStatus(assessment, course);
    const items = outstandingItems(assessment, course);
    if (items.length > 0) outstanding.push({ lessonId: assessment.lessonId, items });
  }
  const completed = Object.values(statuses).filter((s) => s === 'completed').length;
  const rubricBelowMinimum = rubricDimensions.filter((id) => !(course.rubric[id] >= RUBRIC_MINIMUM));
  return {
    statuses,
    completed,
    total: assessments.length,
    outstanding,
    rubricBelowMinimum,
    complete: completed === assessments.length && rubricBelowMinimum.length === 0,
  };
}

export const STATUS_LABEL: Record<LessonStatus, string> = {
  new: 'Not started',
  viewed: 'Viewed',
  started: 'Started',
  completed: 'Completed',
};
