/**
 * Paints saved progress onto any page: lesson state badges, the progress bar
 * and the "continue" link. Pages that embed the assessment rules
 * (#assessments-data) get a full re-evaluation; other pages use cached flags.
 */
import type { Assessment } from '../lib/assessment-schema.ts';
import { STATUS_LABEL, cachedStatus, evaluateCourse, type CourseState, type LessonStatus } from '../lib/evaluate.ts';
import { loadState, saveState } from '../lib/store.ts';

interface IndexEntry {
  id: string;
  path: string;
  title: string;
  number: number;
}

function readJson<T>(id: string): T | null {
  const el = document.getElementById(id);
  if (!el?.textContent) return null;
  try {
    return JSON.parse(el.textContent) as T;
  } catch {
    return null;
  }
}

export function refreshProgressUI(state: CourseState = loadState()): void {
  const index = readJson<IndexEntry[]>('course-index') ?? [];
  const assessments = readJson<Assessment[]>('assessments-data');
  const statuses: Record<string, LessonStatus> = {};

  if (assessments) {
    const rubric = readJson<string[]>('rubric-dimensions') ?? [];
    const result = evaluateCourse(assessments, rubric, state);
    Object.assign(statuses, result.statuses);
    // Keep the cached flags honest for pages that do not load the rules.
    let changed = false;
    for (const [lessonId, status] of Object.entries(result.statuses)) {
      const lesson = state.lessons[lessonId];
      if (lesson && Boolean(lesson.complete) !== (status === 'completed')) {
        lesson.complete = status === 'completed';
        changed = true;
      }
    }
    if (changed) saveState(state);
  } else {
    for (const entry of index) statuses[entry.id] = cachedStatus(state.lessons[entry.id]);
  }

  document.querySelectorAll<HTMLElement>('[data-lesson-state]').forEach((el) => {
    const status = statuses[el.dataset.lessonState ?? ''] ?? 'new';
    el.dataset.state = status;
    el.textContent = STATUS_LABEL[status];
  });

  const total = index.length;
  const completed = index.filter((entry) => statuses[entry.id] === 'completed').length;
  const started = index.filter((entry) => statuses[entry.id] === 'started').length;
  document.querySelectorAll<HTMLElement>('[data-progress]').forEach((el) => {
    const bar = el.querySelector<HTMLElement>('[data-progress-bar]');
    const text = el.querySelector<HTMLElement>('[data-progress-text]');
    const percent = total ? Math.round((completed / total) * 100) : 0;
    if (bar) bar.style.width = `${percent}%`;
    if (text) {
      text.textContent =
        `${completed} of ${total} lessons completed` + (started ? `, ${started} started` : '') + '. Completed means the lesson evidence is saved, not that the page was visited.';
    }
  });

  const next = index.find((entry) => statuses[entry.id] !== 'completed');
  const anyActivity = index.some((entry) => statuses[entry.id] !== 'new');
  document.querySelectorAll<HTMLAnchorElement>('[data-continue]').forEach((link) => {
    if (!next) {
      link.textContent = 'View your completion record';
      link.href = link.dataset.recordPath ?? link.href;
    } else if (anyActivity) {
      link.textContent = `Continue learning: lesson ${next.number}, ${next.title}`;
      link.href = next.path;
    }
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => refreshProgressUI());
} else {
  refreshProgressUI();
}
