export type TimeLeftTone = "ok" | "soon" | "expired";
export type TimeLeft = { label: string; tone: TimeLeftTone };

/**
 * Display text for how long a reviewer has left. Presentation only: the backend decides when a
 * request actually expires. Returns null for an unparseable date so callers keep the static text.
 */
export function timeLeft(expiresAt: string, now: number): TimeLeft | null {
  const expires = Date.parse(expiresAt);
  if (!Number.isFinite(expires) || !Number.isFinite(now)) return null;
  const ms = expires - now;
  if (ms <= 0) return { label: "Expired", tone: "expired" };

  const minutes = Math.ceil(ms / 60_000);
  if (minutes < 60) return { label: `${minutes}m left`, tone: "soon" };

  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  // Floor, not round: a countdown must never show more time than is actually left.
  if (hours >= 48) return { label: `${Math.floor(hours / 24)}d left`, tone: "ok" };
  return { label: rest === 0 ? `${hours}h left` : `${hours}h ${rest}m left`, tone: "ok" };
}
