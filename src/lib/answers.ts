/** Parsing and marking of learner answers. Shared by the browser and the tests. */

export type NumberFormat = 'number' | 'currency' | 'percent' | 'years';

export type ParseResult =
  | { ok: true; value: number }
  | { ok: false; reason: 'empty' | 'invalid' | 'fraction-for-percent' };

/**
 * Parse a typed number.
 * - Accepts a leading R, a trailing unit (kWh, years, %), and spaces.
 * - Commas or spaces are thousands separators when followed by groups of three
 *   digits (82,800 or 82 800). A single comma followed by one or two digits is
 *   read as a decimal comma (2,92). A point is otherwise a decimal point.
 * - Percent fields expect the percentage number (78 or 78%). A bare value of 1
 *   or less (0.78) is rejected as ambiguous instead of being silently converted.
 */
export function parseNumber(raw: string, format: NumberFormat = 'number'): ParseResult {
  let s = raw.normalize('NFKC').trim();
  if (s === '') return { ok: false, reason: 'empty' };
  const hadPercentSign = s.includes('%');
  s = s
    .replace(/^R\s*/i, '')
    .replace(/\s*(kwh|years?|yrs?|y|%|rand|p\.?a\.?)\.?$/i, '')
    .replace(/^R\s*/i, '')
    .replace(/[\s   ']/g, '');
  let negative = false;
  if (/^[-−]/.test(s)) {
    negative = true;
    s = s.slice(1);
  }
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return { ok: false, reason: 'invalid' };

  const commas = (s.match(/,/g) || []).length;
  const points = (s.match(/\./g) || []).length;
  let normalised: string;
  if (commas > 0 && points > 0) {
    const decimal = s.lastIndexOf(',') > s.lastIndexOf('.') ? ',' : '.';
    const thousands = decimal === ',' ? '.' : ',';
    if (s.split(decimal).length !== 2) return { ok: false, reason: 'invalid' };
    normalised = s.split(thousands).join('').replace(decimal, '.');
  } else if (commas > 0) {
    if (/^\d{1,3}(,\d{3})+$/.test(s)) normalised = s.replace(/,/g, '');
    else if (/^\d+,\d{1,2}$/.test(s) || /^\d+,\d{4,}$/.test(s)) normalised = s.replace(',', '.');
    else return { ok: false, reason: 'invalid' };
  } else if (points > 1) {
    if (/^\d{1,3}(\.\d{3})+$/.test(s)) normalised = s.replace(/\./g, '');
    else return { ok: false, reason: 'invalid' };
  } else {
    normalised = s;
  }
  const value = Number(normalised) * (negative ? -1 : 1);
  if (!Number.isFinite(value)) return { ok: false, reason: 'invalid' };
  if (format === 'percent' && !hadPercentSign && Math.abs(value) <= 1 && value !== 0) {
    return { ok: false, reason: 'fraction-for-percent' };
  }
  return { ok: true, value };
}

export interface NumericKey {
  answer: number;
  tolerance: number;
  mistakes?: { value: number; tolerance?: number; feedback: string }[];
}

export type NumericMark =
  | { status: 'correct' }
  | { status: 'wrong'; feedback?: string }
  | { status: 'empty' }
  | { status: 'invalid'; feedback: string };

const EPSILON = 1e-9;

/** Mark one numeric field. Compares the underlying value, not a rounded display. */
export function markNumber(raw: string, key: NumericKey, format: NumberFormat = 'number'): NumericMark {
  const parsed = parseNumber(raw, format);
  if (!parsed.ok) {
    if (parsed.reason === 'empty') return { status: 'empty' };
    if (parsed.reason === 'fraction-for-percent') {
      return { status: 'invalid', feedback: 'This field expects a percentage such as 78 or 78%, not a fraction such as 0.78.' };
    }
    return { status: 'invalid', feedback: 'That does not read as a number. Use digits, with a point for decimals, for example 2.92.' };
  }
  if (Math.abs(parsed.value - key.answer) <= key.tolerance + EPSILON) return { status: 'correct' };
  for (const mistake of key.mistakes ?? []) {
    const tolerance = mistake.tolerance ?? key.tolerance;
    if (Math.abs(parsed.value - mistake.value) <= tolerance + EPSILON) return { status: 'wrong', feedback: mistake.feedback };
  }
  return { status: 'wrong' };
}

/** Numbers mentioned in free text, for the advisory figure check in the briefing. */
export function extractNumbers(textValue: string): number[] {
  const found: number[] = [];
  const pattern = /R?\s?(\d[\d\s,.]*\d|\d)\s?(m\b|million|%)?/gi;
  for (const match of textValue.matchAll(pattern)) {
    const parsed = parseNumber(match[1], 'number');
    if (!parsed.ok) continue;
    const scale = match[2] && /^m|million$/i.test(match[2]) ? 1_000_000 : 1;
    found.push(parsed.value * scale);
  }
  return found;
}

/** True when `value` agrees with a known model figure after sensible rounding. */
export function matchesKnownFigure(value: number, known: number[]): boolean {
  return known.some((k) => {
    if (k === 0) return value === 0;
    const relative = Math.abs(value - k) / Math.abs(k);
    return relative <= 0.006 || Math.abs(value - k) <= 0.011;
  });
}
