/**
 * Financial reference engine: the calculation contract in specification section 3.
 *
 * Pure functions, no rounding of intermediate values. Used to build tables and
 * charts, to set answer keys, and in unit tests against the spec fixtures.
 * Passing those tests does not establish native Excel or Google Sheets behaviour.
 */

export interface Assumptions {
  /** Year 1 tariff in R/kWh. */
  tariff: number;
  tariffEscalation: number;
  discountRate: number;
  degradation: number;
  maintenanceEscalation: number;
  /** Fixed analysis horizon in years. */
  years: number;
}

export interface Proposal {
  id: string;
  /** Installed cost in rand, paid once at time zero. */
  cost: number;
  /** Year 1 generation in kWh. */
  generation: number;
  /** Share of generation used on site, as a fraction (0.78, not 78). */
  selfConsumption: number;
  /** Year 1 maintenance in rand. */
  maintenance: number;
}

export interface YearRow {
  year: number;
  generation: number;
  useful: number;
  tariff: number;
  gross: number;
  maintenance: number;
  net: number;
  discountFactor: number;
  presentValue: number;
  cumulativePresentValue: number;
}

function requireNumber(value: unknown, name: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Missing or invalid input: ${name}`);
  }
  return value;
}

function validate(p: Proposal, a: Assumptions): void {
  requireNumber(p.cost, 'installed cost');
  requireNumber(p.generation, 'generation');
  requireNumber(p.maintenance, 'maintenance');
  const share = requireNumber(p.selfConsumption, 'self-consumption');
  if (share < 0 || share > 1) {
    throw new Error('Self-consumption must be a fraction between 0 and 1 (0.78, not 78)');
  }
  requireNumber(a.tariff, 'tariff');
  requireNumber(a.tariffEscalation, 'tariff escalation');
  requireNumber(a.degradation, 'degradation');
  requireNumber(a.maintenanceEscalation, 'maintenance escalation');
  const rate = requireNumber(a.discountRate, 'discount rate');
  if (rate <= -1) throw new Error('Discount rate must be greater than -100%');
  const years = requireNumber(a.years, 'years');
  if (!Number.isInteger(years) || years < 1) throw new Error('Years must be a positive whole number');
}

export function usefulGeneration(p: Proposal): number {
  return requireNumber(p.generation, 'generation') * requireNumber(p.selfConsumption, 'self-consumption');
}

export function grossSaving(p: Proposal, a: Assumptions): number {
  return usefulGeneration(p) * requireNumber(a.tariff, 'tariff');
}

export function netSaving(p: Proposal, a: Assumptions): number {
  return grossSaving(p, a) - requireNumber(p.maintenance, 'maintenance');
}

/** Simple payback in years, or null when net saving is zero or negative. */
export function payback(p: Proposal, a: Assumptions): number | null {
  const net = netSaving(p, a);
  if (net <= 0) return null;
  return requireNumber(p.cost, 'installed cost') / net;
}

/** Year-by-year schedule. Year 1 uses exponent zero for escalation and degradation. */
export function schedule(p: Proposal, a: Assumptions): YearRow[] {
  validate(p, a);
  const rows: YearRow[] = [];
  let cumulative = -p.cost;
  for (let year = 1; year <= a.years; year += 1) {
    const generation = p.generation * (1 - a.degradation) ** (year - 1);
    const useful = generation * p.selfConsumption;
    const tariff = a.tariff * (1 + a.tariffEscalation) ** (year - 1);
    const gross = useful * tariff;
    const maintenance = p.maintenance * (1 + a.maintenanceEscalation) ** (year - 1);
    const net = gross - maintenance;
    const discountFactor = 1 / (1 + a.discountRate) ** year;
    const presentValue = net * discountFactor;
    cumulative += presentValue;
    rows.push({ year, generation, useful, tariff, gross, maintenance, net, discountFactor, presentValue, cumulativePresentValue: cumulative });
  }
  return rows;
}

/** NPV: installed cost subtracted once at time zero, each year's net saving discounted at year end. */
export function npv(p: Proposal, a: Assumptions): number {
  return schedule(p, a).reduce((sum, row) => sum + row.presentValue, -p.cost);
}

export function withSelfConsumption(p: Proposal, selfConsumption: number): Proposal {
  return { ...p, selfConsumption };
}

/**
 * Proposals with the highest NPV. More than one ID means an exact tie; the
 * source workbook's CHOOSE/MATCH formula would silently report the first.
 */
export function highestNpv(proposals: Proposal[], a: Assumptions): { ids: string[]; value: number } {
  const values = proposals.map((p) => ({ id: p.id, value: npv(p, a) }));
  const best = Math.max(...values.map((v) => v.value));
  return { ids: values.filter((v) => v.value === best).map((v) => v.id), value: best };
}

/**
 * Self-consumption of `varied` at which its NPV equals that of `fixed`.
 * NPV is linear in self-consumption, so two points give the exact answer.
 * Returns null when changing self-consumption does not change the NPV.
 */
export function crossover(varied: Proposal, fixed: Proposal, a: Assumptions): number | null {
  const target = npv(fixed, a);
  const atZero = npv(withSelfConsumption(varied, 0), a);
  const atOne = npv(withSelfConsumption(varied, 1), a);
  const slope = atOne - atZero;
  if (slope === 0) return null;
  return (target - atZero) / slope;
}

export interface Summary {
  id: string;
  useful: number;
  gross: number;
  net: number;
  payback: number | null;
  npv: number;
}

export function summarise(p: Proposal, a: Assumptions): Summary {
  return { id: p.id, useful: usefulGeneration(p), gross: grossSaving(p, a), net: netSaving(p, a), payback: payback(p, a), npv: npv(p, a) };
}
