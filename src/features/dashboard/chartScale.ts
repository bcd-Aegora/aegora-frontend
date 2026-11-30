/** Absorbs float error, so 0.05 gets a 0.05 ceiling and not the next step up. */
const EPS = 1e-9;

/**
 * A readable y-axis top (1, 2 or 5 times a power of ten) at or above the largest amount, so small
 * token amounts such as 0.15 fill the chart instead of being measured against 1. Display only.
 */
export function chartCeiling(amounts: readonly number[]): number {
  const max = Math.max(0, ...amounts);
  if (max <= 0) return 1;
  const unit = 10 ** Math.floor(Math.log10(max));
  const step = [1, 2, 5].find((s) => s * unit >= max * (1 - EPS)) ?? 10;
  return step * unit;
}

/** Axis label that keeps small values distinct: 0.025 stays 0.025. */
export function formatTick(value: number): string {
  return value.toLocaleString("en-US", { maximumFractionDigits: 8 });
}
