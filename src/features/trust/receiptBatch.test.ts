import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiClientError } from "@/lib/api/client";
import type { ApiReceipt, ApiReceiptBatch } from "@/lib/api/types";
import { describeBatchError, describeBatchResult, unanchoredCount } from "./receiptBatch";

const receipt = (anchorStatus: ApiReceipt["anchorStatus"]) => ({ anchorStatus }) as ApiReceipt;
const result = (patch: Partial<ApiReceiptBatch>): ApiReceiptBatch => ({
  status: "ANCHORED",
  count: 2,
  merkleRoot: `0x${"ab".repeat(32)}`,
  reference: null,
  detail: null,
  ...patch,
});
const apiError = (status: number, code: string) =>
  new ApiClientError(status, { code, message: "no", correlationId: "c1" } as never);

test("counts waiting and failed receipts, not anchored ones", () => {
  assert.equal(unanchoredCount([receipt("ANCHORED"), receipt("UNANCHORED"), receipt("FAILED")]), 2);
});

test("reports each batch outcome", () => {
  assert.match(describeBatchResult(result({})).text, /^Anchored 2 receipts under Merkle root /);
  assert.equal(describeBatchResult(result({ status: "NOTHING_PENDING", count: 0 })).tone, "success");
  const failed = describeBatchResult(result({ status: "FAILED", count: 1, detail: "no gas" }));
  assert.deepEqual(failed, { tone: "danger", text: "1 receipt not anchored. no gas" });
});

test("says when batching is off, and never claims nothing happened after a timeout", () => {
  assert.match(describeBatchError(apiError(409, "RECEIPT_BATCHING_DISABLED")).text, /not switched on/);
  assert.match(describeBatchError(apiError(403, "FORBIDDEN")).text, /role is not allowed/);
  assert.match(describeBatchError(new DOMException("t", "TimeoutError")).text, /outcome is unknown/);
});
