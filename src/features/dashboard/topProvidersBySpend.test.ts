import assert from "node:assert/strict";
import test from "node:test";
import type { Transaction } from "@/features/transactions/types";
import { topProvidersBySpend } from "./topProvidersBySpend";

function tx(overrides: Partial<Transaction>): Transaction {
  return {
    id: "tx_1",
    correlationId: "c_1",
    requestedAt: "2026-12-10T00:00:00.000Z",
    agentName: "Bot",
    providerName: "Provider A",
    providerVerified: true,
    serviceName: "Feed",
    amount: "10.00",
    asset: "USDC",
    network: "base-sepolia",
    decision: "ALLOW",
    reasonCodes: [],
    policyVersion: 1,
    outcome: "SETTLED",
    riskNote: "",
    requestHash: "0x1",
    ...overrides,
  };
}

test("topProvidersBySpend aggregates settled spend with exact BigInt math and ignores non-settled", () => {
  const rows = topProvidersBySpend([
    tx({ providerName: "Alpha", amount: "0.10" }),
    tx({ providerName: "Alpha", amount: "0.20" }),
    tx({ providerName: "Beta", amount: "25.50" }),
    tx({ providerName: "Beta", amount: "100.00", outcome: "REFUSED" }),
  ]);

  assert.equal(rows.length, 2);
  assert.equal(rows[0]?.providerName, "Beta");
  assert.equal(rows[0]?.formattedTotal, "25.50 USDC");
  assert.equal(rows[0]?.settledCount, 1);
  assert.equal(rows[1]?.providerName, "Alpha");
  assert.equal(rows[1]?.formattedTotal, "0.30 USDC");
  assert.equal(rows[1]?.settledCount, 2);
});
