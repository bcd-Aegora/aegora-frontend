export const ALLOW_SETTLEMENT_WINDOW_MS = 15 * 60 * 1000;

export function getAllowSettlementExpiry(evaluatedAt: string): number | null {
  const evaluatedAtMs = Date.parse(evaluatedAt);
  return Number.isFinite(evaluatedAtMs)
    ? evaluatedAtMs + ALLOW_SETTLEMENT_WINDOW_MS
    : null;
}

export function isAllowSettlementExpired(
  evaluatedAt: string,
  now: number,
): boolean {
  const expiresAt = getAllowSettlementExpiry(evaluatedAt);
  return expiresAt === null || now >= expiresAt;
}
