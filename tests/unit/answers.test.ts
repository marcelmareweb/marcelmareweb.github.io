import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractNumbers, markNumber, matchesKnownFigure, parseNumber } from '../../src/lib/answers.ts';
import { countWords } from '../../src/lib/wordcount.ts';

const value = (raw: string, format?: Parameters<typeof parseNumber>[1]) => {
  const result = parseNumber(raw, format);
  assert.ok(result.ok, `expected "${raw}" to parse`);
  return result.ok ? result.value : Number.NaN;
};

test('parses plain, grouped and unit-suffixed numbers', () => {
  assert.equal(value('82800'), 82800);
  assert.equal(value('82,800'), 82800);
  assert.equal(value('82 800'), 82800);
  assert.equal(value('82 800 kWh'), 82800);
  assert.equal(value('R231,840', 'currency'), 231840);
  assert.equal(value('R 2 871 276.09', 'currency'), 2871276.09);
  assert.equal(value('R2.871.276,09', 'currency'), 2871276.09);
  assert.equal(value('2,871,276.09', 'currency'), 2871276.09);
  assert.equal(value('2.92 years', 'years'), 2.92);
  assert.equal(value('2,92', 'years'), 2.92);
  assert.equal(value('-5'), -5);
});

test('percent fields take the percentage number and reject bare fractions', () => {
  assert.equal(value('80', 'percent'), 80);
  assert.equal(value('80%', 'percent'), 80);
  assert.equal(value('73.96 %', 'percent'), 73.96);
  assert.equal(value('0.8%', 'percent'), 0.8);
  assert.deepEqual(parseNumber('0.8', 'percent'), { ok: false, reason: 'fraction-for-percent' });
  assert.deepEqual(parseNumber('1', 'percent'), { ok: false, reason: 'fraction-for-percent' });
});

test('empty and invalid input are not treated as zero', () => {
  assert.deepEqual(parseNumber('   '), { ok: false, reason: 'empty' });
  assert.deepEqual(parseNumber('abc'), { ok: false, reason: 'invalid' });
  assert.deepEqual(parseNumber('1,2,3'), { ok: false, reason: 'invalid' });
  assert.deepEqual(parseNumber('1.2.3'), { ok: false, reason: 'invalid' });
  assert.equal(markNumber('', { answer: 0, tolerance: 1 }).status, 'empty');
});

test('marking uses the stated tolerances', () => {
  assert.equal(markNumber('82,800', { answer: 82800, tolerance: 1 }).status, 'correct');
  assert.equal(markNumber('82801', { answer: 82800, tolerance: 1 }).status, 'correct');
  assert.equal(markNumber('82802', { answer: 82800, tolerance: 1 }).status, 'wrong');
  assert.equal(markNumber('2.92', { answer: 2.916891, tolerance: 0.01 }, 'years').status, 'correct');
  assert.equal(markNumber('2.93', { answer: 2.916891, tolerance: 0.01 }, 'years').status, 'wrong');
  assert.equal(markNumber('R2,871,300', { answer: 2871276.09, tolerance: 100 }, 'currency').status, 'correct');
  assert.equal(markNumber('R2,871,000', { answer: 2871276.09, tolerance: 100 }, 'currency').status, 'wrong');
  assert.equal(markNumber('74', { answer: 73.95875382, tolerance: 0.1 }, 'percent').status, 'correct');
  assert.equal(markNumber('73.8', { answer: 73.95875382, tolerance: 0.1 }, 'percent').status, 'wrong');
});

test('known mistakes get targeted feedback', () => {
  const key = { answer: 82800, tolerance: 1, mistakes: [{ value: 8280000, feedback: 'percent stored as 90' }] };
  assert.deepEqual(markNumber('8,280,000', key), { status: 'wrong', feedback: 'percent stored as 90' });
  assert.deepEqual(markNumber('5', key), { status: 'wrong' });
  assert.equal(markNumber('0.78', { answer: 78, tolerance: 0.1 }, 'percent').status, 'invalid');
});

test('word count rule', () => {
  const words = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');
  assert.equal(countWords(''), 0);
  assert.equal(countWords('   \n\t '), 0);
  assert.equal(countWords(words(99)), 99);
  assert.equal(countWords(words(100)), 100);
  assert.equal(countWords(words(101)), 101);
  assert.equal(countWords('  spaced    out\n\nwords\there  '), 4);
  assert.equal(countWords("don't over-think the time-matched data"), 5);
  assert.equal(countWords('R2.871m versus R2.662m'), 3);
  assert.equal(countWords('non breaking space'), 3);
});

test('figures in free text are matched against model results', () => {
  const known = [2871276.0869, 2662434.5738, 2.916891, 3.224252, 73.95875];
  assert.ok(matchesKnownFigure(extractNumbers('NPV of R2.871m')[0], known));
  assert.ok(matchesKnownFigure(extractNumbers('R2,662,435')[0], known));
  assert.ok(matchesKnownFigure(extractNumbers('payback 3.22 years')[0], known));
  assert.ok(matchesKnownFigure(extractNumbers('below about 73.96%')[0], known));
  assert.ok(!matchesKnownFigure(extractNumbers('NPV of R3.5m')[0], known));
});
