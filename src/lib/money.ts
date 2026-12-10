/**
 * Display helpers for integer base-unit money strings.
 * Never use these conversions to authorize a payment — the backend decides.
 */

export const DEFAULT_DECIMALS = 6; // USDC-style

export function baseUnitsToDisplay(
  baseUnits: string,
  decimals = DEFAULT_DECIMALS,
): string {
  const raw = baseUnits.trim();
  if (!/^\d+$/.test(raw)) {
    return baseUnits;
  }
  const padded = raw.padStart(decimals + 1, "0");
  const whole = padded.slice(0, -decimals) || "0";
  const fraction = padded.slice(-decimals).replace(/0+$/, "");
  return fraction.length > 0 ? `${whole}.${fraction}` : whole;
}

export function displayToBaseUnits(
  display: string,
  decimals = DEFAULT_DECIMALS,
): string {
  const trimmed = display.trim();
  if (!/^\d+(\.\d+)?$/.test(trimmed)) {
    throw new Error(`Invalid amount: ${display}`);
  }
  const [wholePart, fractionPart = ""] = trimmed.split(".");
  if (fractionPart.length > decimals) {
    throw new Error(`Too many decimal places (max ${decimals})`);
  }
  const fraction = fractionPart.padEnd(decimals, "0");
  const combined = `${wholePart}${fraction}`.replace(/^0+(?=\d)/, "");
  return combined.length > 0 ? combined : "0";
}
