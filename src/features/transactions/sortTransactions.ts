import type { Transaction } from "./types";

/** Newest `requestedAt` first. Returns a new array; equal timestamps keep input order. */
export function sortByRequestedAtDesc(transactions: readonly Transaction[]): Transaction[] {
  return transactions
    .map((tx, index) => ({ tx, index }))
    .sort((a, b) => {
      const byTime = b.tx.requestedAt.localeCompare(a.tx.requestedAt);
      return byTime !== 0 ? byTime : a.index - b.index;
    })
    .map(({ tx }) => tx);
}
