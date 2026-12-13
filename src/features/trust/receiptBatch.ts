import { ApiClientError } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { ApiReceipt, ApiReceiptBatch } from "@/lib/api/types";
import { shortHash } from "@/lib/format";

/** The receipts a batch would pick up. The backend decides; this only says whether to offer it. */
export function unanchoredCount(receipts: readonly ApiReceipt[]): number {
  return receipts.filter((r) => r.anchorStatus !== "ANCHORED").length;
}

export type BatchMessage = { tone: "success" | "warning" | "danger"; text: string };

export function describeBatchResult(result: ApiReceiptBatch): BatchMessage {
  const receipts = `${result.count} receipt${result.count === 1 ? "" : "s"}`;
  if (result.status === "ANCHORED") {
    const root = result.merkleRoot ? ` under Merkle root ${shortHash(result.merkleRoot)}` : "";
    return { tone: "success", text: `Anchored ${receipts}${root}.` };
  }
  if (result.status === "NOTHING_PENDING") {
    return { tone: "success", text: "Every receipt is already anchored." };
  }
  return {
    tone: result.status === "FAILED" ? "danger" : "warning",
    text: `${receipts} not anchored. ${result.detail ?? "The server gave no reason."}`,
  };
}

export function describeBatchError(error: unknown): BatchMessage | ApiFailure {
  if (error instanceof ApiClientError) {
    if (error.code === "RECEIPT_BATCHING_DISABLED") {
      return {
        tone: "warning",
        text: "Batch anchoring is not switched on for this server, so nothing was sent.",
      };
    }
    if (error.status < 500) {
      return describeApiError(error, { mode: "saving", subject: "receipt anchors" });
    }
  }
  // A timeout or server error can happen after the transaction was sent.
  return {
    tone: "warning",
    text: "The outcome is unknown: the batch may still be anchoring. Reload before trying again.",
  };
}
