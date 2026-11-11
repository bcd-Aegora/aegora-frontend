import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applyDraft, validate, withPublishedVersion } from "./policyDraft";
import type { AgentPolicy, PolicyRules, PolicyVersion } from "./types";

const rules = {
  dailyBudget: "25.00",
  perTxMax: "10.00",
  approvalThreshold: "5.00",
  asset: "USDC",
} as PolicyRules;

const version = (n: number, status: PolicyVersion["status"]): PolicyVersion =>
  ({ version: n, status, rules }) as PolicyVersion;

describe("validate", () => {
  it("accepts positive amounts with up to six decimals", () => {
    assert.deepEqual(validate({ dailyBudget: "25", perTxMax: "10.5", approvalThreshold: "0.000001" }), {});
  });

  it("flags empty, zero, negative and over-precise values per field", () => {
    const errors = validate({ dailyBudget: "", perTxMax: "0", approvalThreshold: "1.1234567" });
    assert.deepEqual(Object.keys(errors).sort(), ["approvalThreshold", "dailyBudget", "perTxMax"]);
    assert.notEqual(validate({ dailyBudget: "-1", perTxMax: "1", approvalThreshold: "1" }).dailyBudget, undefined);
  });
});

describe("applyDraft", () => {
  it("trims the edited limits and keeps other rules", () => {
    const next = applyDraft(rules, { dailyBudget: " 30 ", perTxMax: "12", approvalThreshold: "6" });
    assert.equal(next.dailyBudget, "30");
    assert.equal(next.asset, "USDC");
  });
});

describe("withPublishedVersion", () => {
  it("puts the new version first, supersedes the rest and drops the v0 placeholder", () => {
    const policies = [
      { agentId: "a", versions: [version(2, "ACTIVE"), version(1, "SUPERSEDED")] },
      { agentId: "b", versions: [version(0, "ACTIVE")] },
    ] as AgentPolicy[];
    const out = withPublishedVersion(policies, "a", version(3, "ACTIVE"));
    assert.deepEqual(out[0].versions.map((v) => [v.version, v.status]), [
      [3, "ACTIVE"],
      [2, "SUPERSEDED"],
      [1, "SUPERSEDED"],
    ]);
    assert.equal(out[1], policies[1]);
  });

  it("removes the v0 placeholder when the first policy is published", () => {
    const policies = [{ agentId: "a", versions: [version(0, "ACTIVE")] }] as AgentPolicy[];
    const out = withPublishedVersion(policies, "a", version(1, "ACTIVE"));
    assert.deepEqual(out[0].versions.map((v) => v.version), [1]);
  });
});
