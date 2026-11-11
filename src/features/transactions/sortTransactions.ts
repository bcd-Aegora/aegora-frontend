import type { Transaction } from "./types";
import { toNumber } from "@/lib/format";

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

export type TxSort = "NEWEST" | "OLDEST" | "AMOUNT_DESC" | "AMOUNT_ASC";

export const TX_SORT_OPTIONS: readonly { value: TxSort; label: string }[] = [
  { value: "NEWEST", label: "Newest first" },
  { value: "OLDEST", label: "Oldest first" },
  { value: "AMOUNT_DESC", label: "Highest amount" },
  { value: "AMOUNT_ASC", label: "Lowest amount" },
];

/**
 * Display ordering only. Returns a new array; ties fall back to input order so rows never shuffle.
 * Amounts compare as numbers for ordering and are never summed or converted here.
 */
export function sortTransactions(transactions: readonly Transaction[], sort: TxSort): Transaction[] {
  const compare = (a: Transaction, b: Transaction): number => {
    switch (sort) {
      case "NEWEST":
        return b.requestedAt.localeCompare(a.requestedAt);
      case "OLDEST":
        return a.requestedAt.localeCompare(b.requestedAt);
      case "AMOUNT_DESC":
        return toNumber(b.amount) - toNumber(a.amount);
      case "AMOUNT_ASC":
        return toNumber(a.amount) - toNumber(b.amount);
    }
  };
  return transactions
    .map((tx, index) => ({ tx, index }))
    .sort((a, b) => compare(a.tx, b.tx) || a.index - b.index)
    .map(({ tx }) => tx);
}
