/** Number formatting for display. Marking always uses unrounded values. */
const group = (n: number, decimals: number) =>
  n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

export const num = (n: number, decimals = 0): string => group(n, decimals);
export const rand = (n: number, decimals = 0): string => `${n < 0 ? '−' : ''}R${group(Math.abs(n), decimals)}`;
export const randM = (n: number, decimals = 3): string => `R${(n / 1_000_000).toFixed(decimals)}m`;
export const pct = (fraction: number, decimals = 0): string => `${(fraction * 100).toFixed(decimals)}%`;
export const years = (n: number, decimals = 2): string => n.toFixed(decimals);
