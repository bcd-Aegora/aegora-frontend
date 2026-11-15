import assert from "node:assert/strict";
import test from "node:test";
import { INITIAL_POLICIES } from "@/features/policies/mockPolicies";
import type { AgentPolicy } from "@/features/policies/types";
import { INITIAL_TRANSACTIONS } from "@/features/transactions/mockTransactions";
import type { Transaction } from "@/features/transactions/types";
import { buildAttention, type AttentionInput } from "./buildAttention";

const NOW = new Date("2026-11-14T12:00:00Z");
const DAY = "2026-11-14";
const agent = { id: "agt_1", name: "Atlas", status: "ACTIVE" as const };

const policyWith = (rules: Partial<AgentPolicy["versions"][number]["rules"]>): AgentPolicy => {
  const src = INITIAL_POLICIES[0];
  return {
    ...src,
    agentId: "agt_1",
    agentName: "Atlas",
    versions: [
      { ...src.versions[0], status: "ACTIVE", rules: { ...src.versions[0].rules, expiresAt: "", ...rules } },
    ],
  };
};

const input = (over: Partial<AttentionInput> = {}): AttentionInput => ({
  now: NOW,
  day: DAY,
  agents: [agent],
  pendingCount: 0,
  agentIncidents: [],
  degradedProviders: [],
  transactions: [],
  policies: [],
  ...over,
});

const settled = (amount: string, over: Partial<Transaction> = {}): Transaction => ({
  ...INITIAL_TRANSACTIONS[0],
  agentId: "agt_1",
  agentName: "Atlas",
  outcome: "SETTLED",
  requestedAt: `${DAY}T09:00:00Z`,
  amount,
  ...over,
});

test("nothing to flag returns an empty list", () => {
  assert.deepEqual(buildAttention(input()), []);
});

test("pending approvals, paused agents and degraded providers are listed with links", () => {
  const items = buildAttention(
    input({
      pendingCount: 2,
      agents: [{ ...agent, status: "PAUSED" }],
      degradedProviders: ["Lumen Reports"],
    }),
  );
  assert.deepEqual(
    items.map((i) => i.href),
    ["/approvals", "/agents", "/services?q=Lumen%20Reports"],
  );
  assert.match(items[0].text, /^2 payments are waiting/);
});

test("an agent incident comes first and links to the agent", () => {
  const items = buildAttention(
    input({ pendingCount: 1, agentIncidents: [{ id: "inc_1", agentId: "agt_1", summary: "wallet drained" }] }),
  );
  assert.equal(items[0].href, "/agents/agt_1");
  assert.match(items[0].text, /^Atlas is frozen/);
});

test("a policy expiring in exactly 7 days is flagged; 8 days is not", () => {
  const in7 = new Date(NOW.getTime() + 7 * 86_400_000).toISOString();
  const in8 = new Date(NOW.getTime() + 8 * 86_400_000).toISOString();
  assert.equal(buildAttention(input({ policies: [policyWith({ expiresAt: in7 })] })).length, 1);
  assert.equal(buildAttention(input({ policies: [policyWith({ expiresAt: in8 })] })).length, 0);
});

test("an already expired policy says expired; no or unparseable expiry is ignored", () => {
  const items = buildAttention(input({ policies: [policyWith({ expiresAt: "2026-11-01T00:00:00Z" })] }));
  assert.match(items[0].text, /expired/);
  assert.equal(items[0].href, "/policies");
  assert.equal(buildAttention(input({ policies: [policyWith({ expiresAt: "" })] })).length, 0);
  assert.equal(buildAttention(input({ policies: [policyWith({ expiresAt: "not a date" })] })).length, 0);
});

test("only the ACTIVE policy version is considered for expiry", () => {
  const p = policyWith({ expiresAt: "2026-11-01T00:00:00Z" });
  p.versions[0].status = "SUPERSEDED";
  assert.equal(buildAttention(input({ policies: [p] })).length, 0);
});

test("budget: 80% of the daily budget is flagged, just under is not", () => {
  const rules = { dailyBudget: "10.00", asset: "USDC", network: "eip155:84532" };
  const policies = [policyWith(rules)];
  const at = (amount: string) =>
    buildAttention(input({ policies, transactions: [settled(amount, { asset: "USDC", network: "eip155:84532" })] }));
  assert.equal(at("8.00").length, 1);
  assert.match(at("8.00")[0].text, /80%/);
  assert.equal(at("7.99").length, 0);
});

test("budget ignores other assets, other networks, unsettled rows, other days and zero budgets", () => {
  const rules = { dailyBudget: "10.00", asset: "USDC", network: "eip155:84532" };
  const ok = { asset: "USDC", network: "eip155:84532" };
  const policies = [policyWith(rules)];
  const run = (t: Transaction) => buildAttention(input({ policies, transactions: [t] })).length;
  assert.equal(run(settled("9.00", { ...ok, asset: "DAI" })), 0);
  assert.equal(run(settled("9.00", { ...ok, network: "eip155:8453" })), 0);
  assert.equal(run(settled("9.00", { ...ok, outcome: "REFUSED" })), 0);
  assert.equal(run(settled("9.00", { ...ok, requestedAt: "2026-11-13T09:00:00Z" })), 0);
  assert.equal(
    buildAttention(input({ policies: [policyWith({ ...rules, dailyBudget: "0" })], transactions: [settled("9.00", ok)] })).length,
    0,
  );
});

test("spend matches an agent by id, or by name when the row has no id", () => {
  const rules = { dailyBudget: "10.00", asset: "USDC", network: "eip155:84532" };
  const row = settled("9.00", { asset: "USDC", network: "eip155:84532", agentId: undefined, agentName: "Atlas" });
  assert.equal(buildAttention(input({ policies: [policyWith(rules)], transactions: [row] })).length, 1);
});

test("budget: an exact 80% built from float sums is still flagged and reads 80%", () => {
  const rules = { dailyBudget: "1.00", asset: "USDC", network: "eip155:84532" };
  const ok = { asset: "USDC", network: "eip155:84532" };
  assert.notEqual(0.1 + 0.7, 0.8);
  const items = buildAttention(
    input({ policies: [policyWith(rules)], transactions: [settled("0.1", ok), settled("0.7", ok)] }),
  );
  assert.equal(items.length, 1);
  assert.match(items[0].text, /settled 80% of/);
});

test("revoked agents get no expiry or budget items", () => {
  const rules = { dailyBudget: "1.00", asset: "USDC", network: "eip155:84532", expiresAt: "2026-11-01T00:00:00Z" };
  const items = buildAttention(
    input({
      agents: [{ ...agent, status: "REVOKED" }],
      policies: [policyWith(rules)],
      transactions: [settled("0.9", { asset: "USDC", network: "eip155:84532" })],
    }),
  );
  assert.deepEqual(items, []);
});

test("every item names its subject so links can be told apart", () => {
  const items = buildAttention(
    input({ pendingCount: 1, agents: [{ ...agent, status: "PAUSED" }], degradedProviders: ["Lumen Reports"] }),
  );
  assert.deepEqual(
    items.map((i) => i.subject),
    ["approvals", "Atlas", "Lumen Reports"],
  );
});

test("copy: paused matches the agent page wording and the budget window says UTC", () => {
  const paused = buildAttention(input({ agents: [{ ...agent, status: "PAUSED" }] }))[0];
  assert.match(paused.text, /refused until it is resumed/);
  const rules = { dailyBudget: "10.00", asset: "USDC", network: "eip155:84532" };
  const budget = buildAttention(
    input({ policies: [policyWith(rules)], transactions: [settled("9.00", { asset: "USDC", network: "eip155:84532" })] }),
  )[0];
  assert.match(budget.text, /daily budget today \(UTC\)\./);
});
