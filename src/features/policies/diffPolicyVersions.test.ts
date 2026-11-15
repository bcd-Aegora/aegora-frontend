import assert from "node:assert/strict";
import test from "node:test";
import { diffPolicyVersions } from "./diffPolicyVersions";
import type { PolicyRules, PolicyVersion } from "./types";

const baseRules: PolicyRules = {
  dailyBudget: "15.00",
  perTxMax: "10.00",
  approvalThreshold: "2.00",
  asset: "USDC",
  network: "Base Sepolia",
  providerRule: "Verified providers only",
  categories: "Data, Search",
  velocityLimit: "10 requests per hour",
  expiresAt: "2026-12-31T23:59:00.000Z",
};
const version = (n: number, over: Partial<PolicyRules> = {}): PolicyVersion => ({
  version: n,
  status: "ACTIVE",
  publishedAt: "2026-11-02T14:00:00.000Z",
  publishedBy: "x",
  hash: "0x1",
  anchored: false,
  note: "",
  rules: { ...baseRules, ...over },
});

test("identical rules produce no changes", () => {
  assert.deepEqual(diffPolicyVersions(version(1), version(2)), []);
});

test("a money change is labelled and shown with the asset", () => {
  const changes = diffPolicyVersions(version(1), version(2, { dailyBudget: "25.00" }));
  assert.deepEqual(changes, [{ key: "dailyBudget", label: "Daily budget", before: "15.00 USDC", after: "25.00 USDC" }]);
});

test("several changes follow the fixed field order, not the order they changed in", () => {
  const changes = diffPolicyVersions(
    version(1),
    version(2, { categories: "Data, Search, Reports", perTxMax: "20.00", dailyBudget: "25.00" }),
  );
  assert.deepEqual(
    changes.map((c) => c.key),
    ["dailyBudget", "perTxMax", "categories"],
  );
});

test("text fields show their values as they are", () => {
  const [change] = diffPolicyVersions(version(1), version(2, { providerRule: "Allow: Acme" }));
  assert.deepEqual(change, { key: "providerRule", label: "Providers", before: "Verified providers only", after: "Allow: Acme" });
});

test("expiry shows dates, and an empty expiry reads as no expiry", () => {
  const [change] = diffPolicyVersions(version(1, { expiresAt: "" }), version(2));
  assert.equal(change.label, "Expires");
  assert.equal(change.before, "No expiry");
  assert.equal(change.after, "31 Dec 2026");
});

test("changing the asset is its own change, and money uses each version's own asset", () => {
  const changes = diffPolicyVersions(version(1), version(2, { asset: "DAI", perTxMax: "10.00" }));
  assert.ok(changes.some((c) => c.key === "asset" && c.before === "USDC" && c.after === "DAI"));
  const perTx = changes.find((c) => c.key === "perTxMax");
  assert.deepEqual(perTx && [perTx.before, perTx.after], ["10.00 USDC", "10.00 DAI"]);
});

test("the same expiry day with a different time still shows as a change", () => {
  const changes = diffPolicyVersions(
    version(1, { expiresAt: "2026-12-31T10:00:00.000Z" }),
    version(2, { expiresAt: "2026-12-31T23:59:00.000Z" }),
  );
  assert.equal(changes.length, 1);
  assert.deepEqual([changes[0].before, changes[0].after], ["31 Dec 2026 10:00 UTC", "31 Dec 2026 23:59 UTC"]);
});
