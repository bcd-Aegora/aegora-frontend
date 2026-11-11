import type { ApprovalRequest } from "./types";

/**
 * How long the reviewer has to decide, e.g. "12h" or "45m". Derived from the two timestamps
 * on the record, not from the clock, so server and browser render the same text.
 */
export function requestWindow(entry: Pick<ApprovalRequest, "requestedAt" | "expiresAt">): string {
  const minutes = Math.round((Date.parse(entry.expiresAt) - Date.parse(entry.requestedAt)) / 60_000);
  if (!Number.isFinite(minutes) || minutes <= 0) return "0m";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours >= 48) return `${Math.round(hours / 24)}d`;
  return rest === 0 ? `${hours}h` : `${hours}h ${rest}m`;
}
