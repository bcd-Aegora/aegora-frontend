import { baseUnitsToDisplay, DEFAULT_DECIMALS } from "@/lib/money";

/** The example the hint falls back to when the field holds no whole number yet. */
const EXAMPLE_BASE_UNITS = "50000";

/**
 * The hint under the amount field, converted from what is typed:
 * "Base units: 60000 = 0.06 USDC at 6 decimals". Display only; the API takes the raw base units.
 */
export function amountBaseUnitsHint(
  value: string,
  asset: string,
  decimals = DEFAULT_DECIMALS,
): string {
  const typed = value.trim();
  const baseUnits = /^\d+$/.test(typed) ? typed : EXAMPLE_BASE_UNITS;
  return `Base units: ${baseUnits} = ${baseUnitsToDisplay(baseUnits, decimals)} ${asset} at ${decimals} decimals`;
}
