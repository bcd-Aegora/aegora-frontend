import type { Decision } from "@/lib/domain/decision";
import type { OutcomeGroup } from "./filterTransactions";
import type { TxSort } from "./sortTransactions";

type Filter = Decision | "UNKNOWN" | "ALL";

export type TxViewPreset = "NEEDS_ACTION" | "EXPIRING_SOON" | "HIGH_RISK";

export function applyTxPreset(
  preset: TxViewPreset,
): { filter: Filter; outcome: OutcomeGroup; sort: TxSort; query: string } {
  if (preset === "NEEDS_ACTION") {
    return { filter: "REVIEW", outcome: "HELD", sort: "NEWEST", query: "" };
  }
  if (preset === "EXPIRING_SOON") {
    return { filter: "REVIEW", outcome: "HELD", sort: "OLDEST", query: "" };
  }
  return { filter: "ALL", outcome: "ALL", sort: "AMOUNT_DESC", query: "" };
}
