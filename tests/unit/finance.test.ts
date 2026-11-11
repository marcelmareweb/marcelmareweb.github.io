import { test } from 'node:test';
import assert from 'node:assert/strict';
import { A, B, C, assumptions, crossoverBC, npvCAt, proposals, sensitivity, summaries } from '../../src/lib/case.ts';
import { crossover, highestNpv, npv, payback, schedule, usefulGeneration, withSelfConsumption } from '../../src/lib/finance.ts';

// Independent fixtures from course-specification.md section 3 and prompt 06.
const close = (actual: number, expected: number, tolerance: number, label: string) => {
  const delta = Math.abs(actual - expected);
  assert.ok(delta <= tolerance, `${label}: expected ${expected}, got ${actual} (delta ${delta})`);
};

test('useful generation', () => {
  close(summaries.A.useful, 82800, 1e-6, 'A');
  close(summaries.B.useful, 102850, 1e-6, 'B');
  close(summaries.C.useful, 114660, 1e-6, 'C');
});

test('gross and net Year 1 savings', () => {
  close(summaries.A.gross, 231840, 1e-6, 'gross A');
  close(summaries.B.gross, 287980, 1e-6, 'gross B');
  close(summaries.C.gross, 321048, 1e-6, 'gross C');
  close(summaries.A.net, 222840, 1e-6, 'net A');
  close(summaries.B.net, 276980, 1e-6, 'net B');
  close(summaries.C.net, 307048, 1e-6, 'net C');
});

test('simple payback', () => {
  close(summaries.A.payback as number, 2.916891, 5e-7, 'A');
  close(summaries.B.payback as number, 2.960503, 5e-7, 'B');
  close(summaries.C.payback as number, 3.224252, 5e-7, 'C');
});

test('twenty-year NPV matches the workbook caches', () => {
  close(summaries.A.npv, 2151805.719638, 1e-5, 'A');
  close(summaries.B.npv, 2662434.573829, 1e-5, 'B');
  close(summaries.C.npv, 2871276.086915, 1e-5, 'C');
});

test('C at 60% self-consumption', () => {
  close(npvCAt(0.6), 1941081.026056, 1e-5, 'C@60%');
});

test('C at 72% matches the curriculum figure', () => {
  close(npvCAt(0.72), 2561211.07, 0.01, 'C@72%');
});

test('B/C crossover', () => {
  close(crossoverBC, 0.7395875382, 1e-9, 'crossover');
  close(npvCAt(crossoverBC), summaries.B.npv, 1e-6, 'equal NPV at crossover');
});

test('75% and 72% bracket the crossover', () => {
  assert.ok(npvCAt(0.75) > summaries.B.npv, 'C leads at 75%');
  assert.ok(npvCAt(0.72) < summaries.B.npv, 'B leads at 72%');
  assert.ok(npvCAt(0.74) > summaries.B.npv, 'C leads at 74%');
  assert.ok(npvCAt(0.739) < summaries.B.npv, 'B leads at 73.9%');
});

test('A and B do not change across scenarios', () => {
  for (const row of sensitivity) {
    assert.equal(row.A, summaries.A.npv);
    assert.equal(row.B, summaries.B.npv);
  }
  assert.deepEqual(sensitivity.map((r) => r.highest.join('')), ['C', 'C', 'B', 'B', 'B', 'B', 'B']);
});

test('year 1 uses exponent zero; cost is subtracted once at time zero', () => {
  const rows = schedule(A, assumptions);
  assert.equal(rows.length, 20);
  close(rows[0].net, 222840, 1e-6, 'year 1 net');
  close(rows[0].presentValue, 222840 / 1.1, 1e-6, 'year 1 PV');
  close(rows[1].tariff, 2.8 * 1.06, 1e-12, 'year 2 tariff');
  close(rows[1].generation, 92000 * 0.995, 1e-9, 'year 2 generation');
  close(rows[19].cumulativePresentValue, npv(A, assumptions), 1e-6, 'cumulative equals NPV');
});

test('exact ties are reported as ties', () => {
  const twin = { ...A, id: 'A2' };
  assert.deepEqual(highestNpv([A, twin], assumptions).ids, ['A', 'A2']);
  assert.deepEqual(highestNpv(proposals, assumptions).ids, ['C']);
});

test('no finite payback when net saving is zero or negative', () => {
  assert.equal(payback({ ...A, maintenance: 231840 }, assumptions), null);
  assert.equal(payback({ ...A, maintenance: 500000 }, assumptions), null);
});

test('missing or invalid inputs throw instead of becoming zero', () => {
  assert.throws(() => usefulGeneration({ ...A, generation: undefined as unknown as number }), /generation/);
  assert.throws(() => npv({ ...A, cost: Number.NaN }, assumptions), /installed cost/);
  assert.throws(() => npv(withSelfConsumption(A, 78), assumptions), /fraction/);
  assert.throws(() => npv(A, { ...assumptions, discountRate: -1 }), /Discount rate/);
  assert.throws(() => npv(A, { ...assumptions, years: 0 }), /Years/);
});

test('crossover is null when self-consumption cannot change the result', () => {
  assert.equal(crossover({ ...C, generation: 0 }, B, assumptions), null);
});
