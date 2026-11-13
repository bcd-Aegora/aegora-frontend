import assert from "node:assert/strict";
import { test } from "node:test";
import type { ApiApproval, ApiReceipt } from "@/lib/api/types";
import { approvalSummary, drawerFacts } from "./paymentDrawerModel";
import type { Transaction } from "./types";

const tx = (over: Partial<Transaction> = {}): Transaction => ({
  id: "txn_1",
  correlationId: "cor_1",
  requestedAt: "2026-11-13T10:00:00.000Z",
  agentName: "ResearchBot",
  paymentRequestId: "prq_1234567890abcdef",
  providerName: "Weather",
  providerVerified: true,
  serviceName: "Forecast",
  amount: "5.00",
  asset: "USDC",
  network: "Base Sepolia",
  decision: "ALLOW",
  reasonCodes: [],
  policyVersion: 3,
  outcome: "SETTLED",
  riskNote: "",
  requestHash: "prq",
  ...over,
});

const approval = (over: Partial<ApiApproval> = {}) =>
  ({
    status: "APPROVED",
    decidedBySubject: "user_reviewer",
    decidedAt: "2026-11-13T10:05:00.000Z",
    decisionNote: "ok to pay",
    expiresAt: "2026-11-14T10:00:00.000Z",
    ...over,
  }) as unknown as ApiApproval;

const receipt = (over: Partial<ApiReceipt> = {}) =>
  ({
    receiptHash: "r".repeat(64),
    policyVersion: 3,
    anchorStatus: "ANCHORED",
    anchorReference: "0x" + "b".repeat(64),
    ...over,
  }) as unknown as ApiReceipt;

const labels = (facts: { label: string }[]) => facts.map((f) => f.label);
const get = (facts: { label: string; value: string }[], label: string) =>
  facts.find((f) => f.label === label)?.value;

test("approvalSummary names who decided, when, and the note", () => {
  const text = approvalSummary(approval());
  assert.match(text, /Approved by user_reviewer/);
  assert.match(text, /Note: ok to pay/);
});

test("approvalSummary covers rejected, pending and expired", () => {
  assert.match(approvalSummary(approval({ status: "REJECTED", decisionNote: null })), /Rejected by user_reviewer/);
  assert.equal(approvalSummary(approval({ status: "PENDING" })), "Waiting for a reviewer");
  assert.match(approvalSummary(approval({ status: "EXPIRED" })), /^Expired /);
});

test("a blocked payment with no receipt or approval shows no receipt or approval rows", () => {
  const facts = drawerFacts(tx({ decision: "BLOCK", outcome: "REFUSED" }), { receipt: null, approval: null });
  assert.ok(!labels(facts).includes("Receipt hash"));
  assert.ok(!labels(facts).includes("Anchor"));
  assert.ok(!labels(facts).includes("Approval"));
  assert.equal(get(facts, "Policy"), "v3");
});

test("receipt evidence shows the hash and the anchor, and prefers the receipt's policy version", () => {
  const facts = drawerFacts(tx(), { receipt: receipt({ policyVersion: 4 }), approval: null });
  assert.equal(get(facts, "Policy"), "v4");
  assert.ok(get(facts, "Receipt hash")?.includes("rrrrrrrr"));
  assert.ok(get(facts, "Anchor")?.includes("0xbbbbbb"));
});

test("an unanchored receipt says so", () => {
  const facts = drawerFacts(tx(), { receipt: receipt({ anchorStatus: "UNANCHORED", anchorReference: null }), approval: null });
  assert.equal(get(facts, "Anchor"), "Not anchored yet");
});

test("a failed anchor says so instead of claiming it is pending", () => {
  const facts = drawerFacts(tx(), { receipt: receipt({ anchorStatus: "FAILED", anchorReference: null }), approval: null });
  assert.equal(get(facts, "Anchor"), "Anchoring failed");
});

test("approval row uses the loaded approval, else a waiting label", () => {
  const withApproval = drawerFacts(tx({ decision: "REVIEW", approvalId: "apr_1" }), { receipt: null, approval: approval() });
  assert.match(get(withApproval, "Approval") ?? "", /Approved by user_reviewer/);
  const waiting = drawerFacts(tx({ decision: "REVIEW", approvalId: "apr_1", outcome: "AWAITING_APPROVAL" }), { receipt: null, approval: null });
  assert.equal(get(waiting, "Approval"), "Waiting for a reviewer");
});
