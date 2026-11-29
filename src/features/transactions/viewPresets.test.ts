import test from "node:test";
import assert from "node:assert/strict";
import { applyTxPreset, TX_VIEW_PRESET_LABELS } from "./viewPresets";
import { filterTransactions } from "./filterTransactions";
import type { Transaction, TxOutcome } from "./types";

const row = (id: string, outcome: TxOutcome): Transaction => ({
  id,
  correlationId: "cor_x",
  requestedAt: "2026-11-04T10:00:00.000Z",
  agentName: "ResearchBot",
  providerName: "Lumen Reports",
  providerVerified: true,
  serviceName: "Brief",
  amount: "1.00",
  asset: "USDC",
  network: "Base Sepolia",
  decision: "REVIEW",
  reasonCodes: [],
  policyVersion: 1,
  outcome,
  riskNote: "",
  requestHash: "0x0",
});

test("NEEDS_ACTION preset shows only requests a reviewer still has to decide", () => {
  const state = applyTxPreset("NEEDS_ACTION");
  assert.deepEqual(state, { filter: "REVIEW", outcome: "AWAITING", sort: "NEWEST", query: "" });
  const rows = [row("a", "AWAITING_APPROVAL"), row("b", "APPROVED_SETTLING"), row("c", "SETTLED")];
  assert.deepEqual(
    filterTransactions(rows, state.filter, state.query, state.outcome).map((r) => r.id),
    ["a"],
  );
});

test("OLDEST_WAITING preset puts the oldest awaiting reviews first", () => {
  assert.deepEqual(applyTxPreset("OLDEST_WAITING"), {
    filter: "REVIEW",
    outcome: "AWAITING",
    sort: "OLDEST",
    query: "",
  });
});

test("LARGEST_AMOUNT preset shows the highest amounts first", () => {
  assert.deepEqual(applyTxPreset("LARGEST_AMOUNT"), {
    filter: "ALL",
    outcome: "ALL",
    sort: "AMOUNT_DESC",
    query: "",
  });
});

test("preset labels do not claim expiry or risk the ledger does not carry", () => {
  const labels = Object.values(TX_VIEW_PRESET_LABELS).join(" ");
  assert.doesNotMatch(labels, /expir|risk/i);
});
