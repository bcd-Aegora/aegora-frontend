import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Agent } from "@/features/agents/types";
import type { RulesState } from "@/features/agents/agentRules";
import type { PolicyRules } from "./types";
import { buildAgentPolicy } from "./buildAgentPolicy";

const agent: Pick<Agent, "id" | "name" | "status"> = {
  id: "agent-1",
  name: "Treasury Bot",
  status: "ACTIVE",
};

const sampleRules: PolicyRules = {
  dailyBudget: "50.00",
  perTxMax: "20.00",
  approvalThreshold: "5.00",
  asset: "USDC",
  network: "Base Sepolia",
  providerRule: "Any provider (no allow/deny list)",
  categories: "Data, Search",
  velocityLimit: "10 requests per hour",
  expiresAt: "",
};

describe("buildAgentPolicy", () => {
  it("returns null while rules are unknown or loading", () => {
    assert.equal(buildAgentPolicy(agent, undefined), null);
    assert.equal(buildAgentPolicy(agent, { kind: "loading" }), null);
  });

  it("returns version 0 placeholder when rules are none", () => {
    const policy = buildAgentPolicy(agent, { kind: "none" });
    assert.ok(policy);
    assert.equal(policy.versions[0].version, 0);
    assert.equal(policy.agentId, agent.id);
    assert.equal(policy.agentName, agent.name);
  });

  it("returns version 0 placeholder when rules failed", () => {
    const rules: RulesState = {
      kind: "failed",
      failure: { tone: "danger", text: "unavailable", retryable: true },
    };
    const policy = buildAgentPolicy(agent, rules);
    assert.ok(policy);
    assert.equal(policy.versions[0].version, 0);
  });

  it("copies version and rules when set", () => {
    const policy = buildAgentPolicy(agent, {
      kind: "set",
      version: 2,
      rules: sampleRules,
    });
    assert.equal(policy?.versions[0].version, 2);
    assert.equal(policy?.versions[0].rules.dailyBudget, sampleRules.dailyBudget);
    assert.equal(policy?.versions[0].rules.perTxMax, sampleRules.perTxMax);
  });
});