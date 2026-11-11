/**
 * Learner work is kept in this browser only (DECISIONS.md D-02): localStorage,
 * then sessionStorage, then memory for the current page if both are blocked.
 */
import course from '../data/course.json';
import { emptyState, type CourseState, type LessonState } from './evaluate.ts';

const KEY = course.storageKey;
export type StorageMode = 'local' | 'session' | 'memory';

let memory: string | null = null;
let mode: StorageMode | null = null;

function probe(storage: Storage): boolean {
  try {
    const key = `${KEY}:probe`;
    storage.setItem(key, '1');
    storage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function storageMode(): StorageMode {
  if (mode) return mode;
  try {
    if (probe(window.localStorage)) return (mode = 'local');
  } catch {
    /* blocked */
  }
  try {
    if (probe(window.sessionStorage)) return (mode = 'session');
  } catch {
    /* blocked */
  }
  return (mode = 'memory');
}

function read(): string | null {
  const m = storageMode();
  try {
    if (m === 'local') return window.localStorage.getItem(KEY);
    if (m === 'session') return window.sessionStorage.getItem(KEY);
  } catch {
    /* fall through */
  }
  return memory;
}

export function isCourseState(value: unknown): value is CourseState {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return v.v === 1 && typeof v.lessons === 'object' && v.lessons !== null && typeof v.rubric === 'object' && v.rubric !== null;
}

export function loadState(): CourseState {
  const raw = read();
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (isCourseState(parsed)) return parsed;
    } catch {
      /* corrupt data: start again rather than crash */
    }
  }
  return emptyState(course.version);
}

/** Returns false when the work could not be written to browser storage. */
export function saveState(state: CourseState): boolean {
  state.updatedAt = new Date().toISOString();
  const raw = JSON.stringify(state);
  memory = raw;
  const m = storageMode();
  try {
    if (m === 'local') window.localStorage.setItem(KEY, raw);
    else if (m === 'session') window.sessionStorage.setItem(KEY, raw);
    else return false;
    return true;
  } catch {
    return false;
  }
}

export function ensureLesson(state: CourseState, lessonId: string): LessonState {
  if (!state.lessons[lessonId]) state.lessons[lessonId] = { items: {} };
  return state.lessons[lessonId];
}

export function clearState(): void {
  memory = null;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export function formatDateTime(iso: string | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' });
}
