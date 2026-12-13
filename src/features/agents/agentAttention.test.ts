import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { PolicyRules } from "@/features/policies/types";
import type { Transaction } from "@/features/transactions/types";
import { INITIAL_TRANSACTIONS } from "@/features/transactions/mockTransactions";
import { attentionFor, attentionReasonFor } from "./agentAttention";
import type { Agent } from "./types";

const RULES: PolicyRules = {
  dailyBudget: "10",
  perTxMax: "0.25",
  approvalThreshold: "0.1",
  asset: "USDC",
  network: "Base Sepolia",
  providerRule: "Any provider",
  categories: "Any",
  velocityLimitPerHour: null,
  expiresAt: "",
};

const agent = (id: string, status: Agent["status"] = "ACTIVE", updatedAt = "2026-11-30T12:00:00.000Z"): Agent => ({
  id,
  name: id,
  status,
  network: "Base Sepolia",
  walletLabel: "Test",
  walletProvider: "aegora-test-wallet",
  walletCustody: "TEST_BOUNDED",
  walletAddress: null,
  updatedAt,
});

const empty = {
  frozen: new Set<string>(),
  rules: {},
};

const tx = (over: Partial<Transaction>): Transaction => ({
  ...INITIAL_TRANSACTIONS[0],
  agentId: "a",
  agentName: "a",
  asset: "USDC",
  amount: "8.5",
  outcome: "SETTLED",
  requestedAt: "2026-11-30T10:00:00.000Z",
  ...over,
});

describe("attentionReasonFor", () => {
  it("ignores revoked agents", () => {
    assert.equal(attentionReasonFor(agent("a", "REVOKED"), empty), null);
  });

  it("picks the most serious reason when several apply", () => {
    const a = agent("a", "PAUSED");
    assert.equal(
      attentionReasonFor(a, {
        frozen: new Set(["a"]),
        rules: { a: { kind: "none" } },
        waiting: { kind: "ready", byAgent: new Map([["a", 2]]), amountByAgent: new Map() },
      }),
      "frozen",
    );
  });

  it("detects needs-rules, waiting, paused", () => {
    assert.equal(attentionReasonFor(agent("a"), { ...empty, rules: { a: { kind: "none" } } }), "needs-rules");
    assert.equal(
      attentionReasonFor(agent("a"), {
        ...empty,
        waiting: { kind: "ready", byAgent: new Map([["a", 1]]), amountByAgent: new Map() },
      }),
      "waiting",
    );
    assert.equal(attentionReasonFor(agent("a", "PAUSED"), empty), "paused");
  });

  it("detects near-limit from settled spend", () => {
    assert.equal(
      attentionReasonFor(agent("a"), {
        ...empty,
        rules: { a: { kind: "set", version: 1, rules: RULES } },
        spend: { kind: "ready", day: "2026-11-30", transactions: [tx({})] },
      }),
      "near-limit",
    );
  });
});

describe("attentionFor", () => {
  it("ranks frozen before needs-rules before paused", () => {
    const items = attentionFor([agent("paused", "PAUSED"), agent("missing"), agent("frozen")], {
      frozen: new Set(["frozen"]),
      rules: { missing: { kind: "none" } },
    });
    assert.deepEqual(
      items.map((item) => item.agent.id),
      ["frozen", "missing", "paused"],
    );
  });

  it("returns nothing when the fleet is quiet", () => {
    assert.deepEqual(attentionFor([agent("a")], empty), []);
  });
});
