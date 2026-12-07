/**
 * "My work and record" page: re-evaluates every evidence rule, lists what is
 * outstanding, issues the self-assessed record once, and handles export,
 * import and reset of the learner's browser-stored work.
 */
import type { Assessment, Item } from '../lib/assessment-schema.ts';
import { evaluateCourse, itemSatisfied, STATUS_LABEL, type CourseState, type ItemState } from '../lib/evaluate.ts';
import { clearState, formatDateTime, isCourseState, loadState, saveState, storageMode } from '../lib/store.ts';
import { refreshProgressUI } from './progress-ui.ts';

interface IndexEntry {
  id: string;
  path: string;
  title: string;
  number: number;
}
interface CourseInfo {
  title: string;
  brand: string;
  version: string;
  rubric: { id: string; title: string }[];
  scale: Record<string, string>;
}

const read = <T,>(id: string): T => JSON.parse(document.getElementById(id)?.textContent ?? 'null') as T;
const index = read<IndexEntry[]>('course-index');
const assessments = read<Assessment[]>('assessments-data');
const info = read<CourseInfo>('course-info');
const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;

let state: CourseState = loadState();

function describe(item: Item, st: ItemState | undefined): string[] {
  const s = st ?? {};
  switch (item.type) {
    case 'choice': {
      const option = item.options.find((o) => o.id === s.choice);
      return option && s.submitted ? [option.label] : [];
    }
    case 'numeric':
      return item.fields.filter((f) => (s.values?.[f.id] ?? '').trim() !== '').map((f) => `${f.label}: ${s.values?.[f.id]}`);
    case 'text':
      return (s.text ?? '').trim() ? [(s.text ?? '').trim()] : [];
    case 'fields':
      return item.fields.filter((f) => (s.values?.[f.id] ?? '').trim() !== '').map((f) => `${f.label}: ${s.values?.[f.id]}`);
    case 'checklist':
      return item.checks.filter((c) => s.checks?.[c.id]).map((c) => `Confirmed: ${c.label}`);
    case 'rubric':
      return item.dimensions
        .filter((d) => typeof state.rubric[d.id] === 'number')
        .map((d) => `${info.rubric.find((r) => r.id === d.id)?.title}: ${state.rubric[d.id]} (${info.scale[String(state.rubric[d.id])]})`);
    default:
      return [];
  }
}

function buildMarkdown(): string {
  const result = evaluateCourse(assessments, info.rubric.map((r) => r.id), state);
  const lines: string[] = [];
  lines.push(`# ${info.title}: my learning record`, '');
  if (state.learnerName) lines.push(`Learner: ${state.learnerName}`);
  lines.push(`Course version: ${info.version}`, `Exported: ${formatDateTime(new Date().toISOString())}`);
  lines.push(`Lessons completed: ${result.completed} of ${result.total}`);
  if (state.record) lines.push(`Self-assessed course completion record issued ${formatDateTime(state.record.issuedAt)} (record ${state.record.id}).`);
  lines.push('', 'This record is self-assessed. It is not a qualification, credit or verified certificate.', '');
  lines.push('## Rubric self-ratings', '');
  for (const r of info.rubric) {
    const rating = state.rubric[r.id];
    lines.push(`- ${r.title}: ${typeof rating === 'number' ? `${rating} (${info.scale[String(rating)]})` : 'not rated'}`);
  }
  for (const entry of index) {
    const assessment = assessments.find((a) => a.lessonId === entry.id);
    if (!assessment) continue;
    lines.push('', `## ${entry.number}. ${entry.title}`, '', `Status: ${STATUS_LABEL[result.statuses[entry.id]]}`);
    for (const item of assessment.items) {
      if (item.type === 'recall' || item.type === 'reveal') continue;
      const answers = describe(item, state.lessons[entry.id]?.items[item.id]);
      if (answers.length === 0) continue;
      lines.push('', `### ${item.title}`, '');
      for (const answer of answers) lines.push(answers.length > 1 ? `- ${answer}` : answer);
    }
  }
  return `${lines.join('\n')}\n`;
}

function download(name: string, content: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function announce(message: string, tone: 'ok' | 'error' = 'ok'): void {
  const box = $('[data-role="data-message"]');
  box.dataset.tone = tone;
  box.textContent = message;
}

function render(): void {
  const result = evaluateCourse(assessments, info.rubric.map((r) => r.id), state);

  // Issue the record once, when every rule is met. It is kept afterwards.
  if (result.complete && !state.record) {
    state.record = { id: `SA-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`, issuedAt: new Date().toISOString(), courseVersion: info.version };
    saveState(state);
  }

  const summary = $('[data-role="summary"]');
  summary.textContent = result.complete
    ? 'All twenty lessons are completed and all four rubric ratings are at least 2.'
    : // The progress line above already says how many are completed.
      `${result.outstanding.length} ${result.outstanding.length === 1 ? 'lesson still has' : 'lessons still have'} evidence outstanding.`;

  const list = $('[data-role="outstanding"]');
  list.replaceChildren();
  for (const entry of index) {
    const out = result.outstanding.find((o) => o.lessonId === entry.id);
    if (!out) continue;
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = entry.path;
    a.textContent = `Lesson ${entry.number}: ${entry.title}`;
    li.append(a, document.createTextNode(` (${STATUS_LABEL[result.statuses[entry.id]].toLowerCase()}). Still needed: ${out.items.map((i) => i.title).join('; ')}.`));
    list.append(li);
  }
  $('[data-role="outstanding-section"]').hidden = result.outstanding.length === 0;

  const record = $('[data-role="record"]');
  const pending = $('[data-role="record-pending"]');
  record.hidden = !state.record;
  pending.hidden = Boolean(state.record);
  if (state.record) {
    $('[data-role="record-date"]').textContent = formatDateTime(state.record.issuedAt);
    $('[data-role="record-id"]').textContent = state.record.id;
    $('[data-role="record-version"]').textContent = state.record.courseVersion;
    $('[data-role="record-name"]').textContent = state.learnerName?.trim() || 'Name not added';
    const ratings = $('[data-role="record-ratings"]');
    ratings.replaceChildren();
    for (const r of info.rubric) {
      const li = document.createElement('li');
      const rating = state.rubric[r.id];
      li.textContent = `${r.title}: ${typeof rating === 'number' ? `${rating}, ${info.scale[String(rating)]}` : 'not rated'}`;
      ratings.append(li);
    }
    $('[data-role="record-changed"]').hidden = result.complete;
  }

  const rows = $('[data-role="work"]');
  rows.replaceChildren();
  let any = false;
  for (const entry of index) {
    const assessment = assessments.find((a) => a.lessonId === entry.id);
    if (!assessment) continue;
    const answered = assessment.items
      .filter((item) => item.type !== 'recall' && item.type !== 'reveal')
      .map((item) => ({ item, answers: describe(item, state.lessons[entry.id]?.items[item.id]), ok: itemSatisfied(item, state.lessons[entry.id]?.items[item.id], state) }))
      .filter((x) => x.answers.length > 0);
    if (answered.length === 0) continue;
    any = true;
    const section = document.createElement('section');
    const h = document.createElement('h3');
    h.textContent = `${entry.number}. ${entry.title}`;
    section.append(h);
    const dl = document.createElement('dl');
    for (const { item, answers } of answered) {
      const dt = document.createElement('dt');
      dt.textContent = item.title;
      dl.append(dt);
      for (const answer of answers) {
        const dd = document.createElement('dd');
        dd.style.whiteSpace = 'pre-wrap';
        dd.textContent = answer;
        dl.append(dd);
      }
    }
    section.append(dl);
    rows.append(section);
  }
  $('[data-role="work-empty"]').hidden = any;
  refreshProgressUI(state);
}

const nameInput = $<HTMLInputElement>('#learner-name');
nameInput.value = state.learnerName ?? '';
nameInput.addEventListener('input', () => {
  state.learnerName = nameInput.value;
  saveState(state);
  render();
});

$('[data-action="export-json"]').addEventListener('click', () => {
  download('solar-course-my-work.json', JSON.stringify(state, null, 2), 'application/json');
  announce('Data file downloaded. Keep it somewhere safe; you can import it on another device.');
});
$('[data-action="export-md"]').addEventListener('click', () => {
  download('solar-course-my-record.md', buildMarkdown(), 'text/markdown');
  announce('Readable record downloaded as a Markdown text file.');
});
$('[data-action="print"]').addEventListener('click', () => window.print());

$<HTMLInputElement>('#import-file').addEventListener('change', async (event) => {
  const input = event.currentTarget as HTMLInputElement;
  const file = input.files?.[0];
  if (!file) return;
  try {
    const parsed: unknown = JSON.parse(await file.text());
    if (!isCourseState(parsed)) throw new Error('not a course file');
    if (!window.confirm('Importing replaces the work saved in this browser with the contents of the file. Continue?')) return;
    state = parsed;
    const saved = saveState(state);
    nameInput.value = state.learnerName ?? '';
    render();
    announce(saved ? 'Imported. Your work from the file is now saved in this browser.' : 'Imported for this page only: this browser is blocking storage.', saved ? 'ok' : 'error');
  } catch {
    announce('That file could not be read. Choose a data file exported from this course (solar-course-my-work.json).', 'error');
  } finally {
    input.value = '';
  }
});

$('[data-action="reset"]').addEventListener('click', () => {
  if (!window.confirm('Delete all your answers, progress and record from this browser? This cannot be undone. Export first if you want a copy.')) return;
  clearState();
  state = loadState();
  nameInput.value = '';
  render();
  announce('All course data has been deleted from this browser.');
});

if (storageMode() !== 'local') {
  announce(
    storageMode() === 'session'
      ? 'This browser is keeping your work only until the tab is closed. Export a data file to keep it.'
      : 'This browser is blocking storage, so work cannot be kept between pages. Try another browser or turn off private browsing.',
    'error',
  );
}
render();
