import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ApiClientError } from "@/lib/api/client";
import { defaultApiRules } from "./mapApiPolicy";
import { canDrawScale, carriedFacts, hasLimitChange, limitRows, publishWasRejected } from "./policyReview";
import type { PolicyRules } from "./types";

const rules = {
  dailyBudget: "25",
  perTxMax: "10",
  approvalThreshold: "2",
  asset: "USDC",
} as PolicyRules;

describe("hasLimitChange", () => {
  it("is false when the amounts are the same, however they are typed", () => {
    assert.equal(hasLimitChange(rules, { dailyBudget: "25.00", perTxMax: " 10 ", approvalThreshold: "2.0", velocity: "" }), false);
    assert.equal(hasLimitChange(rules, { dailyBudget: "025", perTxMax: "10", approvalThreshold: "2", velocity: "" }), false);
  });

  it("is true when any one limit differs, including by the smallest unit", () => {
    assert.equal(hasLimitChange(rules, { dailyBudget: "25.000001", perTxMax: "10", approvalThreshold: "2", velocity: "" }), true);
    assert.equal(hasLimitChange(rules, { dailyBudget: "25", perTxMax: "10", approvalThreshold: "3", velocity: "" }), true);
  });

  it("counts an unreadable value as a change, so validation gets to report it", () => {
    assert.equal(hasLimitChange(rules, { dailyBudget: "abc", perTxMax: "10", approvalThreshold: "2", velocity: "" }), true);
    assert.equal(hasLimitChange(rules, { dailyBudget: "", perTxMax: "10", approvalThreshold: "2", velocity: "" }), true);
  });
});

describe("limitRows", () => {
  it("pairs each current limit with the new one, with the asset, and marks what changed", () => {
    assert.deepEqual(limitRows(rules, { dailyBudget: " 30 ", perTxMax: "10.00", approvalThreshold: "2", velocity: "" }), [
      { key: "dailyBudget", label: "Daily budget", before: "25 USDC", after: "30 USDC", changed: true },
      { key: "perTxMax", label: "Per-payment max", before: "10 USDC", after: "10.00 USDC", changed: false },
      { key: "approvalThreshold", label: "Review above", before: "2 USDC", after: "2 USDC", changed: false },
      { key: "velocity", label: "Requests per hour", before: "No velocity limit", after: "No velocity limit", changed: false },
    ]);
  });

  it("reads the request rate as a whole number of requests, and blank as no limit", () => {
    const withVelocity = { ...rules, velocityLimitPerHour: 10 } as PolicyRules;
    assert.deepEqual(
      limitRows(withVelocity, { dailyBudget: "25", perTxMax: "10", approvalThreshold: "2", velocity: "20" }).at(-1),
      { key: "velocity", label: "Requests per hour", before: "10 requests per hour", after: "20 requests per hour", changed: true },
    );
    assert.equal(limitRows(withVelocity, { dailyBudget: "25", perTxMax: "10", approvalThreshold: "2", velocity: "" }).at(-1)?.changed, true);
  });
});

describe("canDrawScale", () => {
  it("draws only when the review limit sits below the per-payment max", () => {
    assert.equal(canDrawScale(rules), true);
    assert.equal(canDrawScale({ ...rules, approvalThreshold: "10" }), false);
    assert.equal(canDrawScale({ ...rules, approvalThreshold: "11" }), false);
  });
});

describe("carriedFacts", () => {
  const edited = ["dailyBudgetBaseUnits", "perTransactionMaxBaseUnits", "approvalThresholdBaseUnits"];

  it("accounts for every rule the form does not edit, so none is carried unseen", () => {
    const rules = defaultApiRules();
    const carried = Object.keys(rules).filter((key) => !edited.includes(key)).sort();
    assert.deepEqual(carriedFacts(rules).map((fact) => fact.key).sort(), carried);
  });

  it("shows the monthly budget, both provider lists, every asset and network, and the start date", () => {
    const facts = carriedFacts({
      ...defaultApiRules(),
      monthlyBudgetBaseUnits: "50000000",
      allowedAssets: ["USDC", "EURC"],
      allowedNetworks: ["eip155:84532", "eip155:8453"],
      providerAllowlist: ["prov_a"],
      providerDenylist: ["prov_b"],
      activeFrom: "2026-11-10T00:00:00.000Z",
    });
    const value = (key: string) => facts.find((fact) => fact.key === key)?.value;
    assert.equal(value("monthlyBudgetBaseUnits"), "50 USDC");
    assert.equal(value("allowedAssets"), "USDC, EURC");
    assert.equal(value("allowedNetworks"), "Base Sepolia, Base");
    assert.equal(value("providerAllowlist"), "prov_a");
    assert.equal(value("providerDenylist"), "prov_b");
    assert.match(String(value("activeFrom")), /Nov 10, 2026/);
  });

  it("says plainly when a rule is unset", () => {
    const facts = carriedFacts({ ...defaultApiRules(), allowedCategories: [], velocityLimitPerHour: null });
    const value = (key: string) => facts.find((fact) => fact.key === key)?.value;
    assert.equal(value("monthlyBudgetBaseUnits"), "None");
    assert.equal(value("providerAllowlist"), "No allow list");
    assert.equal(value("providerDenylist"), "No deny list");
    assert.equal(value("allowedCategories"), "Any");
    assert.equal(value("velocityLimitPerHour"), "No velocity limit");
    assert.equal(value("activeFrom"), "No start date");
    assert.equal(value("expiresAt"), "No expiry");
  });
});

describe("publishWasRejected", () => {
  const failure = (status: number) => new ApiClientError(status, { code: "X", message: "x", correlationId: "c" });

  it("is true only when the API refused the request", () => {
    for (const status of [400, 401, 403, 404, 409, 422, 429]) assert.equal(publishWasRejected(failure(status)), true);
  });

  it("is false when the version may have been saved anyway", () => {
    for (const status of [408, 500, 502, 503, 504]) assert.equal(publishWasRejected(failure(status)), false);
    const timeout = new Error("timed out");
    timeout.name = "TimeoutError";
    assert.equal(publishWasRejected(timeout), false);
    assert.equal(publishWasRejected(new TypeError("fetch failed")), false);
  });
});
