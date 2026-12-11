import type { ApiTransaction } from "@/lib/api/types";

/**
 * Settlement transactions keyed by payment request id. The backend keeps one transaction per
 * payment request (settle returns the existing one), so a key never needs more than one row.
 */
export function transactionsByPaymentRequest(
  rows: readonly ApiTransaction[],
): ReadonlyMap<string, ApiTransaction> {
  const byRequest = new Map<string, ApiTransaction>();
  for (const row of rows) {
    const seen = byRequest.get(row.paymentRequestId);
    // Defensive: if two ever appear, show the newest rather than an arbitrary one.
    if (!seen || Date.parse(row.createdAt) > Date.parse(seen.createdAt)) {
      byRequest.set(row.paymentRequestId, row);
    }
  }
  return byRequest;
}
