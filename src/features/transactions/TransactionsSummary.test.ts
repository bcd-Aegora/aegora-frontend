import assert from "node:assert/strict";
import test from "node:test";
import { getOutcomeTotals } from "./TransactionsSummary";
import type { Transaction, TxOutcome } from "./types";

const tx = (id: string, amount: string, outcome: TxOutcome): Transaction => ({
  id,
  correlationId: `corr_${id}`,
  requestedAt: "2026-11-01T00:00:00.000Z",
  agentName: "OpsBot",
  providerName: "DataCo",
  providerVerified: true,
  serviceName: "Feed",
  amount,
  asset: "USDC",
  network: "Base Sepolia",
  decision: "ALLOW",
  reasonCodes: [],
  policyVersion: 1,
  outcome,
  riskNote: "",
  requestHash: `0x${id}`,
});

test("unknown settlement is totaled separately from money on hold", () => {
  const totals = getOutcomeTotals([
    tx("settled", "10.00", "SETTLED"),
    tx("held", "20.00", "APPROVED_SETTLING"),
    tx("unknown", "30.00", "UNKNOWN_SETTLEMENT"),
    tx("stopped", "40.00", "REFUSED"),
  ]);

  assert.deepEqual(totals, {
    moved: 10,
    held: 20,
    unknown: 30,
    stopped: 40,
  });
});
