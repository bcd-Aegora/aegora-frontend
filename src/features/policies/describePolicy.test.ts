import assert from "node:assert/strict";
import test from "node:test";
import { describePolicy, formatPolicyDate } from "./describePolicy";
import type { PolicyRules } from "./types";

export const rules = (over: Partial<PolicyRules> = {}): PolicyRules => ({
  dailyBudget: "25.00",
  perTxMax: "20.00",
  approvalThreshold: "2.00",
  asset: "USDC",
  network: "Base Sepolia",
  providerRule: "Verified providers only",
  categories: "Data, Search, Reports",
  velocityLimit: "10 requests per hour",
  expiresAt: "2026-12-31T23:59:00.000Z",
  ...over,
});

test("describes a full policy in plain words", () => {
  assert.equal(
    describePolicy(rules()),
    "Allows payments up to 20.00 USDC each and 25.00 USDC a day on Base Sepolia. Verified providers only. Categories: Data, Search, Reports. Limited to 10 requests per hour. Payments above 2.00 USDC are held for a person to review. These rules stop applying on 31 Dec 2026.",
  );
});

test("any category and no velocity limit read naturally", () => {
  const text = describePolicy(rules({ categories: "Any", velocityLimit: "No velocity limit" }));
  assert.match(text, /Any category\./);
  assert.match(text, /No velocity limit\./);
  assert.doesNotMatch(text, /Limited to/);
});

test("deny and allow lists and the open case become sentences", () => {
  assert.match(describePolicy(rules({ providerRule: "Deny: Acme" })), /Deny: Acme\./);
  assert.match(describePolicy(rules({ providerRule: "Any provider (no allow/deny list)" })), /Any provider \(no allow\/deny list\)\./);
});

test("an empty expiry says there is none; an unparseable one is left out", () => {
  assert.match(describePolicy(rules({ expiresAt: "" })), /No expiry date\.$/);
  const text = describePolicy(rules({ expiresAt: "soon" }));
  assert.doesNotMatch(text, /expiry|stop applying/i);
});

test("formatPolicyDate is UTC day-month-year, or null", () => {
  assert.equal(formatPolicyDate("2026-12-31T23:59:00.000Z"), "31 Dec 2026");
  assert.equal(formatPolicyDate("2026-01-01T00:00:00Z"), "1 Jan 2026");
  assert.equal(formatPolicyDate(""), null);
  assert.equal(formatPolicyDate("nope"), null);
});

test("September is always the three-letter month", () => {
  assert.equal(formatPolicyDate("2026-09-05T00:00:00Z"), "5 Sep 2026");
});
