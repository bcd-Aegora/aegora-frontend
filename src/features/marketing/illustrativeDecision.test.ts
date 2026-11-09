import assert from "node:assert/strict";
import test from "node:test";
import { illustrativeDecision } from "./illustrativeDecision";

const valid = { amount: "25", limit: "100", threshold: "50", verified: true };
test("illustrative rules cover approval boundary and review", () => {
  assert.equal(illustrativeDecision(valid).decision, "ALLOW");
  assert.equal(illustrativeDecision({ ...valid, amount: "50.00" }).decision, "ALLOW");
  assert.equal(illustrativeDecision({ ...valid, amount: "50.01" }).decision, "REVIEW");
  assert.equal(illustrativeDecision({ ...valid, amount: "100" }).decision, "REVIEW");
});
test("blocking rules precede approval and retain every blocking reason", () => {
  const result = illustrativeDecision({ ...valid, amount: "101", verified: false });
  assert.equal(result.decision, "BLOCK");
  assert.equal(result.reasons.length, 2);
});
test("invalid amounts never produce an authorization-looking decision", () => {
  for (const amount of ["", "-1", "0", "NaN", "Infinity", "1e3", "0.001", "1000000"]) {
    assert.equal(illustrativeDecision({ ...valid, amount }).decision, null);
  }
  assert.equal(illustrativeDecision({ ...valid, threshold: "101" }).decision, null);
});
