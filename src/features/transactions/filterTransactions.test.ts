import assert from "node:assert/strict";
import test from "node:test";
import { filterTransactions, OUTCOME_GROUP_OPTIONS } from "./filterTransactions";
import type { Transaction } from "./types";

const base = {
  correlationId: "corr_a",
  requestedAt: "2026-11-01T00:00:00.000Z",
  providerVerified: true,
  amount: "1.00",
  asset: "USDC",
  network: "Base Sepolia",
  reasonCodes: [],
  policyVersion: 1,
  outcome: "SETTLED",
  riskNote: "",
  requestHash: "0xabc",
} as const;

const txs = [
  { ...base, id: "tx_1", agentName: "ResearchBot", providerName: "DataCo", serviceName: "Market feed", decision: "ALLOW" },
  { ...base, id: "tx_2", agentName: "OpsBot", providerName: "Unknown LLC", serviceName: "Scrape", decision: "BLOCK", outcome: "REFUSED" },
] as unknown as Transaction[];

test("returns everything for ALL with an empty query", () => {
  assert.equal(filterTransactions(txs, "ALL", "  ").length, 2);
});

test("filters by decision", () => {
  assert.deepEqual(filterTransactions(txs, "BLOCK", "").map((t) => t.id), ["tx_2"]);
});

test("matches agent, provider or id case-insensitively and combines with the decision", () => {
  assert.deepEqual(filterTransactions(txs, "ALL", "researchbot").map((t) => t.id), ["tx_1"]);
  assert.deepEqual(filterTransactions(txs, "ALL", "TX_2").map((t) => t.id), ["tx_2"]);
  assert.equal(filterTransactions(txs, "ALLOW", "unknown").length, 0);
});

test("rows with no recorded decision match only the UNKNOWN filter", () => {
  const withUnknown = [
    ...txs,
    { ...base, id: "tx_3", agentName: "OpsBot", providerName: "DataCo", serviceName: "Feed", decision: null },
  ] as unknown as Transaction[];
  assert.deepEqual(filterTransactions(withUnknown, "UNKNOWN", "").map((t) => t.id), ["tx_3"]);
  assert.ok(!filterTransactions(withUnknown, "ALLOW", "").some((t) => t.id === "tx_3"));
});

test("unknown settlement has its own outcome filter and is not on hold", () => {
  const withUnknownSettlement = [
    ...txs,
    {
      ...base,
      id: "tx_3",
      agentName: "OpsBot",
      providerName: "DataCo",
      serviceName: "Feed",
      decision: "ALLOW",
      outcome: "UNKNOWN_SETTLEMENT",
    },
  ] as unknown as Transaction[];

  assert.deepEqual(
    filterTransactions(withUnknownSettlement, "ALL", "", "UNKNOWN").map((t) => t.id),
    ["tx_3"],
  );
  assert.ok(!filterTransactions(withUnknownSettlement, "ALL", "", "HELD").some((t) => t.id === "tx_3"));
  assert.ok(OUTCOME_GROUP_OPTIONS.some((option) =>
    option.value === "UNKNOWN" && option.label === "Settlement unknown"
  ));
});
