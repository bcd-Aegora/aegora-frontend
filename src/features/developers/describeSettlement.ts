import { ApiClientError } from "@/lib/api/client";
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

/** Settle refusals raised before anything is sent on chain: retrying after the fix is safe. */
const REFUSED_BEFORE_SENDING = new Set([
  "PAYMENT_PAYTO_UNRESOLVED",
  "CHAIN_SYNC_PENDING",
  "CHAIN_SYNC_FAILED",
  "DECISION_STALE",
  "APPROVAL_EXPIRED",
]);

/**
 * Text for a settle call the API answered with an error (status < 500). A conflict can also mean a
 * payment for this request already exists, so only known pre-send refusals say that no money moved.
 */
export function describeSettleError(error: ApiClientError): string {
  const ref = error.correlationId ? ` Reference ${error.correlationId}.` : "";
  if (error.status === 401) return `Your session has expired. Sign in again; nothing was paid.${ref}`;
  if (error.status === 403) return `Your role cannot settle payments in this workspace. Nothing was paid.${ref}`;
  if (REFUSED_BEFORE_SENDING.has(error.code)) {
    return `Settlement refused: ${error.message} (${error.code}). No money moved.${ref}`;
  }
  return `Settlement refused: ${error.message} (${error.code}). Check Payments before you try again.${ref}`;
}
