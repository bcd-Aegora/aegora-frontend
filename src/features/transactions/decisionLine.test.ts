import assert from "node:assert/strict";
import test from "node:test";
import { INITIAL_TRANSACTIONS } from "./mockTransactions";
import { buildDecisionLine, isCleanlySettled } from "./decisionLine";
import type { Transaction } from "./types";

const base = INITIAL_TRANSACTIONS[0];
const tx = (over: Partial<Transaction>): Transaction => ({
  ...base,
  approvalId: undefined,
  approvedBy: undefined,
  receiptHash: undefined,
  ...over,
});
const states = (t: Transaction) => buildDecisionLine(t).map((s) => `${s.id}:${s.state}`);

test("always six steps in order, with the policy version in the label", () => {
  const steps = buildDecisionLine(tx({ policyVersion: 3 }));
  assert.deepEqual(
    steps.map((s) => s.id),
    ["request", "policy", "decision", "approval", "settlement", "receipt"],
  );
  assert.equal(steps[1].label, "Policy v3");
});

test("ALLOW and settled with a receipt: approval skipped, rest done", () => {
  assert.deepEqual(
    states(tx({ decision: "ALLOW", outcome: "SETTLED", receiptHash: "0xabc" })),
    ["request:done", "policy:done", "decision:done", "approval:skipped", "settlement:done", "receipt:done"],
  );
});

test("settled without a receipt in the ledger shows receipt as unknown, not done", () => {
  const steps = buildDecisionLine(tx({ decision: "ALLOW", outcome: "SETTLED" }));
  assert.equal(steps[5].state, "unknown");
});

test("REVIEW awaiting approval: approval and settlement pending, receipt not reached", () => {
  assert.deepEqual(
    states(tx({ decision: "REVIEW", outcome: "AWAITING_APPROVAL" })),
    ["request:done", "policy:done", "decision:done", "approval:pending", "settlement:pending", "receipt:skipped"],
  );
});

test("REVIEW approved and settling: approval done, settlement pending", () => {
  const s = states(tx({ decision: "REVIEW", outcome: "APPROVED_SETTLING", approvedBy: "Priya" }));
  assert.equal(s[3], "approval:done");
  assert.equal(s[4], "settlement:pending");
});

test("unknown settlement preserves uncertainty instead of claiming no funds moved", () => {
  const steps = buildDecisionLine(tx({ decision: "REVIEW", outcome: "UNKNOWN_SETTLEMENT" }));
  assert.equal(steps[3].state, "done");
  assert.deepEqual(
    [steps[4].state, steps[4].note],
    ["unknown", "Status not confirmed"],
  );
  assert.equal(steps[5].state, "unknown");
  assert.ok(!steps.some((step) => step.note === "No funds moved"));
});

test("REVIEW rejected and expired fail at approval and say no funds moved", () => {
  for (const outcome of ["REJECTED", "EXPIRED"] as const) {
    const steps = buildDecisionLine(tx({ decision: "REVIEW", outcome }));
    assert.equal(steps[3].state, "failed");
    assert.equal(steps[4].state, "skipped");
    assert.equal(steps[4].note, "No funds moved");
  }
});

test("BLOCK ends at the decision: approval, settlement and receipt are skipped", () => {
  const steps = buildDecisionLine(tx({ decision: "BLOCK", outcome: "REFUSED" }));
  assert.deepEqual(
    steps.map((s) => s.state),
    ["done", "done", "done", "skipped", "skipped", "skipped"],
  );
  assert.equal(steps[4].note, "No funds moved");
});

test("decision label names the decision in words", () => {
  assert.equal(buildDecisionLine(tx({ decision: "ALLOW" }))[2].label, "Allowed");
  assert.equal(buildDecisionLine(tx({ decision: "REVIEW" }))[2].label, "Held for review");
  assert.equal(buildDecisionLine(tx({ decision: "BLOCK" }))[2].label, "Blocked");
});

test("a row with no recorded policy version shows the policy step as unknown, not v0", () => {
  const policy = buildDecisionLine(tx({ policyVersion: 0 }))[1];
  assert.deepEqual([policy.label, policy.state, policy.note], ["Policy", "unknown", "Not recorded"]);
});

test("a row with no recorded decision is unknown, never allowed", () => {
  const steps = buildDecisionLine(tx({ decision: null, outcome: "SETTLED", receiptHash: "0xabc" }));
  const decision = steps.find((s) => s.id === "decision");
  const approval = steps.find((s) => s.id === "approval");
  assert.deepEqual([decision?.state, decision?.label, decision?.note], ["unknown", "Decision", "Not recorded"]);
  assert.equal(approval?.state, "unknown");
  assert.ok(!steps.some((s) => s.label === "Allowed"));
});

test("only a fully confirmed settlement counts as clean", () => {
  const settled = { outcome: "SETTLED", receiptHash: "0xabc" } as const;
  assert.equal(isCleanlySettled(tx({ ...settled, decision: "ALLOW" })), true);
  assert.equal(isCleanlySettled(tx({ ...settled, decision: "REVIEW" })), true);
});

test("anything waiting, stopped, contradictory or unconfirmed is not clean", () => {
  const settled = { outcome: "SETTLED", receiptHash: "0xabc", decision: "ALLOW" } as const;
  assert.equal(isCleanlySettled(tx({ ...settled, receiptHash: undefined })), false);
  assert.equal(isCleanlySettled(tx({ ...settled, decision: null })), false);
  assert.equal(isCleanlySettled(tx({ ...settled, decision: "BLOCK" })), false);
  assert.equal(isCleanlySettled(tx({ ...settled, policyVersion: 0 })), false);
  for (const outcome of [
    "AWAITING_APPROVAL",
    "APPROVED_SETTLING",
    "UNKNOWN_SETTLEMENT",
    "REJECTED",
    "EXPIRED",
    "REFUSED",
  ] as const) {
    assert.equal(isCleanlySettled(tx({ ...settled, decision: "REVIEW", outcome })), false, outcome);
  }
});
