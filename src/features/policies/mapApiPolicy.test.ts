import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  apiRulesToDisplay,
  defaultApiRules,
  mergeDisplayIntoApiRules,
} from "./mapApiPolicy";

describe("mapApiPolicy", () => {
  it("round-trips display limits into base units", () => {
    const base = defaultApiRules();
    const merged = mergeDisplayIntoApiRules(base, {
      dailyBudget: "10.5",
      perTxMax: "3",
      approvalThreshold: "1.25",
      velocity: "10",
    });
    assert.equal(merged.dailyBudgetBaseUnits, "10500000");
    assert.equal(merged.perTransactionMaxBaseUnits, "3000000");
    assert.equal(merged.approvalThresholdBaseUnits, "1250000");
  });

  it("formats API rules for the console", () => {
    const display = apiRulesToDisplay(defaultApiRules());
    assert.equal(display.asset, "USDC");
    assert.equal(display.network, "Base Sepolia");
    assert.equal(display.dailyBudget, "25");
    assert.equal(display.approvalThreshold, "2");
  });
});
