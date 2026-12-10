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
    assert.deepEqual(validate({ dailyBudget: "25", perTxMax: "10.5", approvalThreshold: "0.000001", velocity: "" }), {});
  });

  it("flags empty, zero, negative and over-precise values per field", () => {
    const errors = validate({ dailyBudget: "", perTxMax: "0", approvalThreshold: "1.1234567", velocity: "" });
    assert.deepEqual(Object.keys(errors).sort(), ["approvalThreshold", "dailyBudget", "perTxMax"]);
    assert.notEqual(validate({ dailyBudget: "-1", perTxMax: "1", approvalThreshold: "1", velocity: "" }).dailyBudget, undefined);
  });

  it("keeps the request rate optional, and accepts only a whole number of requests", () => {
    const ok = (velocity: string) => validate({ dailyBudget: "25", perTxMax: "10", approvalThreshold: "2", velocity });
    assert.deepEqual(ok(""), {});
    assert.deepEqual(ok("20"), {});
    for (const bad of ["0", "-1", "1.5", "abc"]) {
      assert.notEqual(ok(bad).velocity, undefined, bad);
    }
  });
});

describe("applyDraft", () => {
  it("trims the edited limits and keeps other rules", () => {
    const next = applyDraft(rules, { dailyBudget: " 30 ", perTxMax: "12", approvalThreshold: "6", velocity: "" });
    assert.equal(next.dailyBudget, "30");
    assert.equal(next.asset, "USDC");
  });

  it("turns a typed request rate into a number, and a blank one into no limit", () => {
    const draft = { dailyBudget: "25", perTxMax: "10", approvalThreshold: "2" };
    assert.equal(applyDraft(rules, { ...draft, velocity: "20" }).velocityLimitPerHour, 20);
    assert.equal(applyDraft(rules, { ...draft, velocity: " 7 " }).velocityLimitPerHour, 7);
    assert.equal(applyDraft(rules, { ...draft, velocity: "" }).velocityLimitPerHour, null);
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
