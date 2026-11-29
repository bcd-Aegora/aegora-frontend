import type { Decision } from "@/lib/domain/decision";
import type { OutcomeGroup } from "./filterTransactions";
import type { TxSort } from "./sortTransactions";

type Filter = Decision | "UNKNOWN" | "ALL";

/**
 * Display shortcuts over fields the ledger really has. The ledger carries no expiry or risk score,
 * so presets are named for what they do (age, amount), never for something they only imply.
 */
export type TxViewPreset = "NEEDS_ACTION" | "OLDEST_WAITING" | "LARGEST_AMOUNT";

export const TX_VIEW_PRESET_LABELS: Record<TxViewPreset, string> = {
  NEEDS_ACTION: "Needs action",
  OLDEST_WAITING: "Oldest waiting",
  LARGEST_AMOUNT: "Largest amount",
};

export function applyTxPreset(
  preset: TxViewPreset,
): { filter: Filter; outcome: OutcomeGroup; sort: TxSort; query: string } {
  // Needs action = a reviewer still has to decide. Approved-and-settling rows need nobody.
  if (preset === "NEEDS_ACTION") {
    return { filter: "REVIEW", outcome: "AWAITING", sort: "NEWEST", query: "" };
  }
  if (preset === "OLDEST_WAITING") {
    return { filter: "REVIEW", outcome: "AWAITING", sort: "OLDEST", query: "" };
  }
  return { filter: "ALL", outcome: "ALL", sort: "AMOUNT_DESC", query: "" };
}
