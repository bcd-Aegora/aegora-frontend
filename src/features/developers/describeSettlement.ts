import type { ApiTransaction } from "@/lib/api/types";

/** Block explorers for networks that settle on chain. Display only. */
const EXPLORER_TX: Record<string, string> = {
  "eip155:84532": "https://sepolia.basescan.org/tx/",
  "eip155:8453": "https://basescan.org/tx/",
};

/** A link to the settlement transaction, when the reference is an on-chain hash on a known network. */
export function explorerTxUrl(network: string, settlementReference: string | null): string | null {
  const base = EXPLORER_TX[network];
  if (!base || !settlementReference || !/^0x[0-9a-fA-F]{64}$/.test(settlementReference)) return null;
  return `${base}${settlementReference}`;
}

export type SettlementView = {
  tone: "success" | "info" | "warning" | "danger";
  title: string;
  detail: string;
};

/**
 * Plain-language state of a settle call. Every message says whether money moved.
 * UNCERTAIN is never retried from here: it is reconciled from chain evidence in Payments.
 */
export function describeSettlement(tx: Pick<ApiTransaction, "status" | "failureDetail">): SettlementView {
  switch (tx.status) {
    case "SETTLED":
      return {
        tone: "success",
        title: "Settled",
        detail: "The payment went through and the funds moved to the provider.",
      };
    case "CREATED":
    case "SUBMITTED":
      return {
        tone: "info",
        title: "In progress",
        detail: "The payment was sent and is waiting for confirmation. Follow it in Payments.",
      };
    case "FAILED":
      return {
        tone: "danger",
        title: "Failed",
        detail: tx.failureDetail
          ? `The payment was refused, so no money moved: ${tx.failureDetail}`
          : "The payment was refused, so no money moved.",
      };
    case "UNCERTAIN":
      return {
        tone: "warning",
        title: "Outcome unknown",
        detail:
          "Aegora could not confirm whether funds moved. Do not pay again: open Payments to reconcile it from chain evidence.",
      };
  }
}
