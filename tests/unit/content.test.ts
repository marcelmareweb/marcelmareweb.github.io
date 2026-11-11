import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { engineValue } from '../../src/lib/case.ts';
import { emptyState, evaluateCourse, itemSatisfied, lessonSatisfied, lessonStatus, type CourseState } from '../../src/lib/evaluate.ts';
import type { Assessment, Item } from '../../src/lib/assessment-schema.ts';
import { countWords } from '../../src/lib/wordcount.ts';

const dir = new URL('../../src/content/assessments/', import.meta.url);
// The JSON files omit fields that the schema defaults; apply the same defaults here.
const withDefaults = (raw: Record<string, unknown>): Assessment =>
  ({
    ...raw,
    items: (raw.items as Record<string, unknown>[]).map((item) => ({
      required: !['recall', 'reveal'].includes(item.type as string),
      hints: [],
      ...(item.type === 'choice' ? { graded: true, lock: false } : {}),
      ...(item.type === 'numeric' ? { format: 'number', unit: '' } : {}),
      ...(item.type === 'text' ? { minWords: 5, rows: 4, selfChecks: [] } : {}),
      ...item,
      ...(item.type === 'rubric' ? { dimensions: (item.dimensions as { id: string; required?: boolean }[]).map((d) => ({ required: true, ...d })) } : {}),
    })),
  }) as unknown as Assessment;
const assessments: Assessment[] = readdirSync(dir)
  .filter((f) => f.endsWith('.json'))
  .sort()
  .map((f) => withDefaults(JSON.parse(readFileSync(new URL(f, dir), 'utf8'))));
const byId = (id: string) => assessments.find((a) => a.lessonId === id) as Assessment;
const item = (lesson: string, id: string) => byId(lesson).items.find((i) => i.id === id) as Item;
const rubric = ['model', 'analysis', 'recommendation', 'scepticism'];

test('there are twenty assessments', () => {
  assert.equal(assessments.length, 20);
});

test('every numeric answer key agrees with the finance engine', () => {
  let checked = 0;
  for (const assessment of assessments) {
    for (const it of assessment.items) {
      if (it.type !== 'numeric') continue;
      for (const field of it.fields) {
        if (!field.engine) continue;
        const delta = Math.abs(field.answer - engineValue(field.engine));
        assert.ok(delta < 0.01, `${assessment.lessonId} ${it.id}.${field.id}: key ${field.answer} vs engine ${engineValue(field.engine)}`);
        checked += 1;
      }
    }
  }
  assert.equal(checked, 17, 'expected seventeen engine-backed answer keys');
});

test('answer tolerances follow the specification', () => {
  const tolerance = (lesson: string, id: string) => (item(lesson, id) as Extract<Item, { type: 'numeric' }>).fields.map((f) => f.tolerance);
  assert.deepEqual(tolerance('L06', 'useful'), [1, 1, 1]); // useful generation ±1 kWh
  assert.deepEqual(tolerance('L09', 'gross'), [1, 1, 1]); // money ±R1
  assert.deepEqual(tolerance('L10', 'payback'), [0.01, 0.01, 0.01]); // payback ±0.01 years
  assert.deepEqual(tolerance('L13', 'npvc'), [100, 100, 100]); // NPV ±R100
  assert.deepEqual(tolerance('L14', 'crossover'), [0.1]); // crossover ±0.1 percentage point
});

test('a visit alone completes nothing', () => {
  const state = emptyState('test');
  for (const a of assessments) state.lessons[a.lessonId] = { viewedAt: 'now', items: {} };
  const result = evaluateCourse(assessments, rubric, state);
  assert.equal(result.completed, 0);
  assert.equal(result.complete, false);
  assert.ok(Object.values(result.statuses).every((s) => s === 'viewed'));
});

test('a forged completed flag is ignored', () => {
  const state = emptyState('test');
  for (const a of assessments) state.lessons[a.lessonId] = { viewedAt: 'now', complete: true, completedAt: 'now', items: {} };
  assert.equal(evaluateCourse(assessments, rubric, state).completed, 0);
});

test('graded choice: correct only after submitting the right option', () => {
  const purpose = item('L01', 'purpose');
  const state = emptyState('test');
  assert.equal(itemSatisfied(purpose, { choice: 'qualified' }, state), false, 'selected but not checked');
  assert.equal(itemSatisfied(purpose, { choice: 'largest', submitted: true }, state), false);
  assert.equal(itemSatisfied(purpose, { choice: 'qualified', submitted: true }, state), true);
});

test('the baseline accepts any measure', () => {
  const metric = item('L05', 'metric');
  assert.equal(metric.type, 'choice');
  if (metric.type !== 'choice') return;
  assert.equal(metric.graded, false);
  assert.equal(metric.lock, true);
  for (const option of metric.options) {
    assert.equal(itemSatisfied(metric, { choice: option.id, submitted: true }, emptyState('test')), true);
  }
});

test('numeric items need every field correct and submitted', () => {
  const useful = item('L06', 'useful');
  const state = emptyState('test');
  const right = { a: '82,800', b: '102 850', c: '114660 kWh' };
  assert.equal(itemSatisfied(useful, { values: right }, state), false, 'typed but not checked');
  assert.equal(itemSatisfied(useful, { values: right, submitted: true }, state), true);
  assert.equal(itemSatisfied(useful, { values: { ...right, c: '82800' }, submitted: true }, state), false);
  assert.equal(itemSatisfied(useful, { values: { a: '82800', b: '102850' }, submitted: true }, state), false, 'missing is not zero');
});

test('the briefing enforces at most 100 words', () => {
  const briefing = item('L18', 'briefing');
  const text = (n: number) => Array.from({ length: n }, () => 'word').join(' ');
  const state = emptyState('test');
  assert.equal(itemSatisfied(briefing, { text: text(100) }, state), true);
  assert.equal(itemSatisfied(briefing, { text: text(101) }, state), false);
  assert.equal(itemSatisfied(briefing, { text: '' }, state), false);
});

test('rubric: lesson 18 needs three ratings of 2 or more; the fourth is provisional', () => {
  const ratings = item('L18', 'ratings');
  const state = emptyState('test');
  state.rubric = { model: 2, analysis: 3, recommendation: 2 };
  assert.equal(itemSatisfied(ratings, undefined, state), false, 'fourth not yet rated');
  state.rubric.scepticism = 1;
  assert.equal(itemSatisfied(ratings, undefined, state), true, 'provisional fourth may be below 2');
  state.rubric.model = 1;
  assert.equal(itemSatisfied(ratings, undefined, state), false, 'no compensation by a high score elsewhere');
});

test('rubric: lesson 20 needs the fourth rating at 2 or more', () => {
  const final = item('L20', 'final-rating');
  const state = emptyState('test');
  state.rubric = { model: 3, analysis: 3, recommendation: 3, scepticism: 1 };
  assert.equal(itemSatisfied(final, undefined, state), false);
  state.rubric.scepticism = 2;
  assert.equal(itemSatisfied(final, undefined, state), true);
});

/** Build a state in which every required item is satisfied. */
function completeState(recommend: string): CourseState {
  const state = emptyState('test');
  state.rubric = { model: 2, analysis: 2, recommendation: 2, scepticism: 2 };
  for (const a of assessments) {
    const items: Record<string, Record<string, unknown>> = {};
    for (const it of a.items) {
      if (it.type === 'choice') items[it.id] = { choice: (it.graded ? it.options.find((o) => o.correct) : it.options[0])!.id, submitted: true };
      if (it.type === 'numeric') items[it.id] = { values: Object.fromEntries(it.fields.map((f) => [f.id, String(f.answer)])), submitted: true };
      if (it.type === 'text') items[it.id] = { text: Array.from({ length: Math.max(it.minWords, 1) }, () => 'word').join(' '), checks: Object.fromEntries(it.selfChecks.map((c) => [c.id, true])) };
      if (it.type === 'fields') items[it.id] = { values: Object.fromEntries(it.fields.map((f) => [f.id, f.kind === 'select' ? recommend : 'answer'])) };
      if (it.type === 'checklist') items[it.id] = { checks: Object.fromEntries(it.checks.map((c) => [c.id, true])) };
    }
    state.lessons[a.lessonId] = { viewedAt: 'now', items };
  }
  return state;
}

test('the course completes when every evidence rule is met, for A, B or C alike', () => {
  for (const proposal of ['System A', 'System B', 'System C']) {
    const result = evaluateCourse(assessments, rubric, completeState(proposal));
    assert.equal(result.completed, 20, `recommending ${proposal}`);
    assert.equal(result.complete, true, `recommending ${proposal}`);
  }
});

test('removing one piece of evidence removes completion', () => {
  const state = completeState('System B');
  state.lessons.L09.items.trace.text = '';
  const result = evaluateCourse(assessments, rubric, state);
  assert.equal(result.statuses.L09, 'started');
  assert.equal(result.complete, false);
  assert.equal(lessonSatisfied(byId('L10'), state), true);
});

test('a rubric rating below 2 blocks course completion', () => {
  const state = completeState('System C');
  state.rubric.analysis = 1;
  const result = evaluateCourse(assessments, rubric, state);
  assert.equal(result.complete, false);
  assert.deepEqual(result.rubricBelowMinimum, ['analysis']);
  assert.equal(lessonStatus(byId('L18'), state), 'started');
});

test('illustrative recommendations are within the 100-word limit', () => {
  const exemplars = JSON.parse(readFileSync(new URL('../../src/data/exemplars.json', import.meta.url), 'utf8'));
  assert.equal(exemplars.recommendations.length, 3);
  for (const r of exemplars.recommendations) assert.ok(countWords(r.text) <= 100, `${r.proposal}: ${countWords(r.text)} words`);
});
