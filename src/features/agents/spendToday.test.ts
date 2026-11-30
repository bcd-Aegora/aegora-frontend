import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Transaction } from "@/features/transactions/types";
import { INITIAL_TRANSACTIONS } from "@/features/transactions/mockTransactions";
import { settledToday, spentFor } from "./spendToday";

const tx = (over: Partial<Transaction>): Transaction => ({
  ...INITIAL_TRANSACTIONS[0],
  agentId: "agt_1",
  agentName: "Atlas",
  asset: "USDC",
  amount: "2.50",
  outcome: "SETTLED",
  requestedAt: "2026-11-30T08:00:00.000Z",
  ...over,
});

const ASK = { agentId: "agt_1", agentName: "Atlas", asset: "USDC", day: "2026-11-30" };

describe("spentFor", () => {
  const agent = { id: "agt_1", name: "Atlas" };

  it("adds the day's settled payments once they have loaded", () => {
    const spend = { kind: "ready", transactions: [tx({})], day: "2026-11-30" } as const;
    assert.equal(spentFor(spend, agent, "USDC"), 2.5);
  });

  it("is unknown, not zero, while loading, after a failure or without permission", () => {
    assert.equal(spentFor({ kind: "loading" }, agent, "USDC"), null);
    assert.equal(spentFor({ kind: "failed" }, agent, "USDC"), null);
    assert.equal(spentFor(undefined, agent, "USDC"), null);
  });
});

describe("settledToday", () => {
  it("adds this agent's settled payments of the day in the same asset", () => {
    assert.equal(settledToday([tx({}), tx({ amount: "1.25" })], ASK), 3.75);
  });

  it("ignores other agents, other days, other assets and anything not settled", () => {
    const others = [
      tx({ agentId: "agt_2" }),
      tx({ requestedAt: "2026-11-29T23:59:59.000Z" }),
      tx({ asset: "ETH" }),
      tx({ outcome: "REFUSED" }),
    ];
    assert.equal(settledToday(others, ASK), 0);
  });

  it("falls back to the name only for rows that carry no agent id", () => {
    assert.equal(settledToday([tx({ agentId: undefined })], ASK), 2.5);
    assert.equal(settledToday([tx({ agentId: "agt_2", agentName: "Atlas" })], ASK), 0);
  });
});
