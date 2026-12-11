import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiClientError } from "@/lib/api/client";
import { describeSettleError, describeSettlement, explorerTxUrl } from "./describeSettlement";

const HASH = `0x${"ab".repeat(32)}`;

test("links a Base Sepolia settlement hash to BaseScan", () => {
  assert.equal(explorerTxUrl("eip155:84532", HASH), `https://sepolia.basescan.org/tx/${HASH}`);
});

test("gives no link for a non-hash reference, an unknown network or no reference", () => {
  assert.equal(explorerTxUrl("eip155:84532", "stub_ref_1"), null);
  assert.equal(explorerTxUrl("eip155:1", HASH), null);
  assert.equal(explorerTxUrl("eip155:84532", null), null);
});

test("says money moved only when settled", () => {
  assert.equal(describeSettlement({ status: "SETTLED", failureDetail: null }).tone, "success");
  for (const status of ["CREATED", "SUBMITTED"] as const) {
    assert.equal(describeSettlement({ status, failureDetail: null }).title, "In progress");
  }
});

test("explains a failure, with the reason when there is one", () => {
  const view = describeSettlement({ status: "FAILED", failureDetail: "InsufficientBalance" });
  assert.equal(view.tone, "danger");
  assert.match(view.detail, /no money moved: InsufficientBalance/);
});

test("never suggests paying again when the outcome is unknown", () => {
  const view = describeSettlement({ status: "UNCERTAIN", failureDetail: null });
  assert.equal(view.tone, "warning");
  assert.match(view.detail, /Do not pay again/);
});

function refusal(status: number, code: string, message = "refused") {
  return new ApiClientError(status, { code, message, correlationId: "ref-1" });
}

test("a pre-send refusal says no money moved and does not claim the record changed", () => {
  const text = describeSettleError(refusal(409, "PAYMENT_PAYTO_UNRESOLVED", 'No payTo for "prov_1"'));
  assert.match(text, /No payTo for "prov_1" \(PAYMENT_PAYTO_UNRESOLVED\)\. No money moved\. Reference ref-1\./);
  assert.doesNotMatch(text, /record changed/);
});

test("any other conflict sends the user to Payments instead of promising nothing moved", () => {
  const text = describeSettleError(refusal(409, "TRANSACTION_INVALID_TRANSITION"));
  assert.match(text, /Check Payments before you try again/);
  assert.doesNotMatch(text, /No money moved/);
});
