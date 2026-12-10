import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { amountBaseUnitsHint } from "./amountHint";

describe("amountBaseUnitsHint", () => {
  it("converts the amount in the field", () => {
    assert.equal(
      amountBaseUnitsHint("60000", "USDC"),
      "Base units: 60000 = 0.06 USDC at 6 decimals",
    );
    assert.equal(
      amountBaseUnitsHint("50000", "USDC"),
      "Base units: 50000 = 0.05 USDC at 6 decimals",
    );
  });

  it("keeps the fractional part only when there is one", () => {
    assert.equal(amountBaseUnitsHint("1000000", "USDC"), "Base units: 1000000 = 1 USDC at 6 decimals");
    assert.equal(amountBaseUnitsHint("1234567", "USDC"), "Base units: 1234567 = 1.234567 USDC at 6 decimals");
  });

  it("uses the asset the form is set to", () => {
    assert.match(amountBaseUnitsHint("60000", "EURC"), /0\.06 EURC at 6 decimals$/);
  });

  it("shows the example while the field is empty or not a whole number", () => {
    const example = "Base units: 50000 = 0.05 USDC at 6 decimals";
    assert.equal(amountBaseUnitsHint("", "USDC"), example);
    assert.equal(amountBaseUnitsHint("  ", "USDC"), example);
    assert.equal(amountBaseUnitsHint("0.5", "USDC"), example);
    assert.equal(amountBaseUnitsHint("abc", "USDC"), example);
  });

  it("shows zero as zero rather than falling back", () => {
    assert.equal(amountBaseUnitsHint("0", "USDC"), "Base units: 0 = 0 USDC at 6 decimals");
  });
});
