import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { canDrawScale, hasLimitChange, limitRows } from "./policyReview";
import type { PolicyRules } from "./types";

const rules = {
  dailyBudget: "25",
  perTxMax: "10",
  approvalThreshold: "2",
  asset: "USDC",
} as PolicyRules;

describe("hasLimitChange", () => {
  it("is false when the amounts are the same, however they are typed", () => {
    assert.equal(hasLimitChange(rules, { dailyBudget: "25.00", perTxMax: " 10 ", approvalThreshold: "2.0" }), false);
    assert.equal(hasLimitChange(rules, { dailyBudget: "025", perTxMax: "10", approvalThreshold: "2" }), false);
  });

  it("is true when any one limit differs, including by the smallest unit", () => {
    assert.equal(hasLimitChange(rules, { dailyBudget: "25.000001", perTxMax: "10", approvalThreshold: "2" }), true);
    assert.equal(hasLimitChange(rules, { dailyBudget: "25", perTxMax: "10", approvalThreshold: "3" }), true);
  });

  it("counts an unreadable value as a change, so validation gets to report it", () => {
    assert.equal(hasLimitChange(rules, { dailyBudget: "abc", perTxMax: "10", approvalThreshold: "2" }), true);
    assert.equal(hasLimitChange(rules, { dailyBudget: "", perTxMax: "10", approvalThreshold: "2" }), true);
  });
});

describe("limitRows", () => {
  it("pairs each current limit with the new one, with the asset, and marks what changed", () => {
    assert.deepEqual(limitRows(rules, { dailyBudget: " 30 ", perTxMax: "10.00", approvalThreshold: "2" }), [
      { key: "dailyBudget", label: "Daily budget", before: "25 USDC", after: "30 USDC", changed: true },
      { key: "perTxMax", label: "Per-payment max", before: "10 USDC", after: "10.00 USDC", changed: false },
      { key: "approvalThreshold", label: "Review above", before: "2 USDC", after: "2 USDC", changed: false },
    ]);
  });
});

describe("canDrawScale", () => {
  it("draws only when the review limit sits below the per-payment max", () => {
    assert.equal(canDrawScale(rules), true);
    assert.equal(canDrawScale({ ...rules, approvalThreshold: "10" }), false);
    assert.equal(canDrawScale({ ...rules, approvalThreshold: "11" }), false);
  });
});
