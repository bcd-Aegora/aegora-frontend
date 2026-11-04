/** Fixed locale + UTC so server and browser render identical text (no hydration mismatch). */
export function formatUtc(iso: string): string {
  return `${new Date(iso).toLocaleString("en-US", {
    timeZone: "UTC",
    dateStyle: "medium",
    timeStyle: "short",
  })} UTC`;
}

/** Amounts stay strings end to end; the backend owns precision. */
export function formatAmount(amount: string, asset: string): string {
  return `${amount} ${asset}`;
}

/** 0xabc…1234 — enough to compare by eye, never the whole hash in a row. */
export function shortHash(value: string, head = 8, tail = 6): string {
  return value.length <= head + tail + 1 ? value : `${value.slice(0, head)}…${value.slice(-tail)}`;
}

/** Display-only helper (meters, summaries). Never used to decide a payment. */
export function toNumber(amount: string): number {
  const parsed = Number.parseFloat(amount);
  return Number.isFinite(parsed) ? parsed : 0;
}
