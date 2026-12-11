import assert from "node:assert/strict";
import { test } from "node:test";
import { describeSettlement, explorerTxUrl } from "./describeSettlement";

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
