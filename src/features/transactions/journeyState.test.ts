import assert from "node:assert/strict";
import test from "node:test";
import { getJourneyStage, getPrimaryAction, type JourneyStage } from "./journeyState";
import { INITIAL_TRANSACTIONS } from "./mockTransactions";
import type { Transaction, TxOutcome } from "./types";

const tx = (over: Partial<Transaction> = {}): Transaction => ({
  id: "txn_test",
  correlationId: "cor_test",
  requestedAt: "2026-11-04T10:00:00.000Z",
  agentName: "ResearchBot",
  providerName: "Provider",
  providerVerified: true,
  serviceName: "Service",
  amount: "1.00",
  asset: "USDC",
  network: "Base Sepolia",
  decision: "ALLOW",
  reasonCodes: [],
  policyVersion: 3,
  outcome: "SETTLED",
  riskNote: "",
  requestHash: "0xabc",
  ...over,
});

test("maps settled outcome to SETTLED with VIEW_EVIDENCE action", () => {
  const row = INITIAL_TRANSACTIONS.find((item) => item.outcome === "SETTLED");
  assert.ok(row);
  assert.equal(getJourneyStage(row), "SETTLED");
  assert.equal(getPrimaryAction("SETTLED"), "VIEW_EVIDENCE");
});

test("maps ledger outcomes to journey stages", () => {
  const cases: { outcome: TxOutcome; stage: JourneyStage }[] = [
    { outcome: "AWAITING_APPROVAL", stage: "AWAITING_APPROVAL" },
    { outcome: "APPROVED_SETTLING", stage: "SETTLING" },
    { outcome: "UNKNOWN_SETTLEMENT", stage: "UNKNOWN_SETTLEMENT" },
    { outcome: "REFUSED", stage: "FAILED" },
    { outcome: "REJECTED", stage: "FAILED" },
    { outcome: "EXPIRED", stage: "FAILED" },
  ];
  for (const { outcome, stage } of cases) {
    assert.equal(getJourneyStage(tx({ outcome })), stage, outcome);
  }
});

test("unknown settlement triggers the retry-settlement panel action", () => {
  const stage = getJourneyStage(tx({ outcome: "UNKNOWN_SETTLEMENT" }));
  assert.equal(stage, "UNKNOWN_SETTLEMENT");
  assert.equal(getPrimaryAction(stage), "RETRY_SETTLEMENT");
});

test("maps primary actions for each journey stage", () => {
  const expected: Record<JourneyStage, string> = {
    DRAFT: "NONE",
    POLICY_EVALUATED: "REQUEST_APPROVAL",
    AWAITING_APPROVAL: "APPROVE_OR_REJECT",
    SETTLING: "VIEW_EVIDENCE",
    SETTLED: "VIEW_EVIDENCE",
    FAILED: "NONE",
    UNKNOWN_SETTLEMENT: "RETRY_SETTLEMENT",
  };
  for (const [stage, action] of Object.entries(expected)) {
    assert.equal(getPrimaryAction(stage as JourneyStage), action, stage);
  }
});

test("mock ledger rows avoid UNKNOWN_SETTLEMENT", () => {
  for (const row of INITIAL_TRANSACTIONS) {
    assert.notEqual(getJourneyStage(row), "UNKNOWN_SETTLEMENT", row.id);
  }
});