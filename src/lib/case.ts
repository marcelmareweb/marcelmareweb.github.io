import caseData from '../data/case.json' with { type: 'json' };
import { crossover, npv, summarise, withSelfConsumption, type Assumptions, type Proposal, type Summary } from './finance.ts';

/** The Cape Manufacturing case, wired to the finance engine. */

export const assumptions: Assumptions = {
  tariff: caseData.assumptions.tariff.value,
  tariffEscalation: caseData.assumptions.tariffEscalation.value,
  discountRate: caseData.assumptions.discountRate.value,
  degradation: caseData.assumptions.degradation.value,
  maintenanceEscalation: caseData.assumptions.maintenanceEscalation.value,
  years: caseData.assumptions.years.value,
};

export const proposals: Proposal[] = caseData.proposals.map((p) => ({
  id: p.id,
  cost: p.cost,
  generation: p.generation,
  selfConsumption: p.selfConsumption,
  maintenance: p.maintenance,
}));

const byId = (id: string): Proposal => {
  const found = proposals.find((p) => p.id === id);
  if (!found) throw new Error(`Unknown proposal ${id}`);
  return found;
};

export const A = byId('A');
export const B = byId('B');
export const C = byId('C');

export const summaries: Record<string, Summary> = Object.fromEntries(proposals.map((p) => [p.id, summarise(p, assumptions)]));

/** NPV of System C at a given self-consumption, everything else unchanged. */
export function npvCAt(selfConsumption: number): number {
  return npv(withSelfConsumption(C, selfConsumption), assumptions);
}

/** The Test Assumptions table: C varies, A and B stay fixed. */
export const sensitivity = caseData.scenarios.map((rate) => {
  const c = npvCAt(rate);
  const values = { A: summaries.A.npv, B: summaries.B.npv, C: c };
  const best = Math.max(values.A, values.B, values.C);
  const highest = (Object.keys(values) as (keyof typeof values)[]).filter((k) => values[k] === best);
  return { rate, ...values, highest };
});

/** C self-consumption at which B and C have equal NPV (about 73.96%). */
export const crossoverBC = crossover(C, B, assumptions) as number;

/**
 * Resolve an "engine" path used by assessment answer keys, for example
 * "useful.A", "npv.C", "npvC@0.72", "crossoverBC%".
 */
export function engineValue(path: string): number {
  if (path === 'crossoverBC%') return crossoverBC * 100;
  const at = path.match(/^npvC@([\d.]+)$/);
  if (at) return npvCAt(Number(at[1]));
  const [measure, id] = path.split('.');
  const summary = summaries[id];
  if (!summary) throw new Error(`Unknown engine path ${path}`);
  const value = summary[measure as keyof Summary];
  if (typeof value !== 'number') throw new Error(`Unknown engine path ${path}`);
  return value;
}

export { caseData };
