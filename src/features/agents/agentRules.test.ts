import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { AgentPolicy, PolicyRules, PolicyVersion } from "@/features/policies/types";
import { activeRules, needsRules, rulesStateFrom, setupSteps, type RulesById } from "./agentRules";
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

const version = (over: Partial<PolicyVersion>): PolicyVersion => ({
  version: 1,
  status: "ACTIVE",
  publishedAt: "2026-11-01T00:00:00.000Z",
  publishedBy: "user_demo",
  hash: "abc",
  anchored: false,
  note: "",
  rules: RULES,
  ...over,
});

const policy = (versions: PolicyVersion[]): AgentPolicy => ({
  agentId: "agt_1",
  agentName: "One",
  agentStatus: "ACTIVE",
  versions,
});

const agent = (over: Partial<Agent> = {}): Agent => ({
  id: "agt_1",
  name: "One",
  status: "ACTIVE",
  walletLabel: "Test wallet",
  walletAddress: null,
  walletProvider: "aegora-test-wallet",
  walletCustody: "TEST_BOUNDED",
  network: "Base Sepolia",
  updatedAt: "2026-11-01T00:00:00.000Z",
  ...over,
});

describe("activeRules", () => {
  it("returns the version whose status is ACTIVE, not simply the newest", () => {
    const found = activeRules(policy([version({ version: 2, status: "SUPERSEDED" }), version({ version: 1 })]));
    assert.equal(found?.version, 1);
  });

  it("returns null for no policy, a retired policy, or the version-0 placeholder", () => {
    assert.equal(activeRules(null), null);
    assert.equal(activeRules(policy([version({ status: "RETIRED" })])), null);
    assert.equal(activeRules(policy([version({ version: 0 })])), null);
  });
});

describe("rulesStateFrom", () => {
  it("is set with the limits when a version is active", () => {
    assert.deepEqual(rulesStateFrom(policy([version({ version: 3 })])), { kind: "set", version: 3, rules: RULES });
  });

  it("is none without an active version", () => {
    assert.deepEqual(rulesStateFrom(null), { kind: "none" });
  });
});

describe("needsRules", () => {
  const rules: RulesById = { agt_1: { kind: "none" } };

  it("is true for an active or paused agent known to have no rules", () => {
    assert.equal(needsRules(agent(), rules), true);
    assert.equal(needsRules(agent({ status: "PAUSED" }), rules), true);
  });

  it("is false for a revoked agent: it can never be given rules", () => {
    assert.equal(needsRules(agent({ status: "REVOKED" }), rules), false);
  });

  it("is false while the answer is unknown, so a slow or failed load is never reported as missing", () => {
    assert.equal(needsRules(agent(), {}), false);
    assert.equal(needsRules(agent(), { agt_1: { kind: "loading" } }), false);
    assert.equal(
      needsRules(agent(), { agt_1: { kind: "failed", failure: { tone: "danger", text: "x", retryable: true } } }),
      false,
    );
  });

  it("is false when rules are set", () => {
    assert.equal(needsRules(agent(), { agt_1: { kind: "set", version: 1, rules: RULES } }), false);
  });
});

describe("setupSteps", () => {
  const states = (input: Parameters<typeof setupSteps>[0]) => setupSteps(input).map((step) => step.state);

  it("makes spending rules the current step for a new agent", () => {
    assert.deepEqual(states({ hasRules: false, requestCount: 0 }), ["done", "current", "upcoming"]);
  });

  it("moves to the first request once rules exist", () => {
    assert.deepEqual(states({ hasRules: true, requestCount: 0 }), ["done", "done", "current"]);
  });

  it("is complete once a request exists", () => {
    assert.deepEqual(states({ hasRules: true, requestCount: 2 }), ["done", "done", "done"]);
  });

  it("still asks for rules when requests exist but no rules are active", () => {
    assert.deepEqual(states({ hasRules: false, requestCount: 2 }), ["done", "current", "done"]);
  });
});
