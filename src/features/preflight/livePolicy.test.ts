import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildLivePolicyRules, providerSlug } from "./livePolicy";

describe("providerSlug", () => {
  it("lowercases and joins words with underscores", () => {
    assert.equal(providerSlug("Atlas Research · demo provider"), "prov_atlas_research_demo_provider");
  });

  it("falls back to demo for an empty or symbol-only name", () => {
    assert.equal(providerSlug("   "), "prov_demo");
    assert.equal(providerSlug("···"), "prov_demo");
  });

  it("caps the slug length", () => {
    assert.equal(providerSlug("a".repeat(200)).length, "prov_".length + 48);
  });

  it("appends _unverified when the provider is not verified", () => {
    assert.equal(providerSlug("Atlas", false), "prov_atlas_unverified");
    assert.ok(providerSlug("a".repeat(200), false).endsWith("_unverified"));
    assert.ok(providerSlug("a".repeat(200), false).length <= "prov_".length + 36 + "_unverified".length);
  });
});

describe("buildLivePolicyRules", () => {
  it("passes the three chosen amounts through as base units and keeps the fixed live rules", () => {
    const rules = buildLivePolicyRules("100.00", "25.00", "1000.00");
    assert.equal(rules.perTransactionMaxBaseUnits, "100000000");
    assert.equal(rules.approvalThresholdBaseUnits, "25000000");
    assert.equal(rules.dailyBudgetBaseUnits, "1000000000");
    assert.deepEqual(rules.allowedAssets, ["USDC"]);
    assert.deepEqual(rules.allowedNetworks, ["eip155:84532"]);
  });
});
