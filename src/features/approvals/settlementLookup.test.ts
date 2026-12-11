import assert from "node:assert/strict";
import test from "node:test";
import type { ApiTransaction } from "@/lib/api/types";
import { transactionsByPaymentRequest } from "./settlementLookup";

const tx = (id: string, paymentRequestId: string, status: ApiTransaction["status"], createdAt: string) =>
  ({ id, paymentRequestId, status, createdAt }) as ApiTransaction;

test("finds a payment request's transaction", () => {
  const map = transactionsByPaymentRequest([
    tx("tx_1", "pr_1", "SETTLED", "2026-12-11T09:00:00.000Z"),
    tx("tx_2", "pr_2", "FAILED", "2026-12-11T09:05:00.000Z"),
  ]);
  assert.equal(map.get("pr_1")?.status, "SETTLED");
  assert.equal(map.get("pr_2")?.status, "FAILED");
  assert.equal(map.get("pr_3"), undefined);
});

test("keeps the newest transaction if a payment request ever has two", () => {
  const map = transactionsByPaymentRequest([
    tx("tx_new", "pr_1", "UNCERTAIN", "2026-12-11T09:10:00.000Z"),
    tx("tx_old", "pr_1", "FAILED", "2026-12-11T09:00:00.000Z"),
  ]);
  assert.equal(map.get("pr_1")?.id, "tx_new");
});
