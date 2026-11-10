import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { baseUnitsToDisplay, displayToBaseUnits } from "./money";

describe("money helpers", () => {
  it("formats USDC-style base units for display", () => {
    assert.equal(baseUnitsToDisplay("1500000"), "1.5");
    assert.equal(baseUnitsToDisplay("1000000"), "1");
    assert.equal(baseUnitsToDisplay("1"), "0.000001");
  });

  it("converts display amounts to base units", () => {
    assert.equal(displayToBaseUnits("1.5"), "1500000");
    assert.equal(displayToBaseUnits("1"), "1000000");
    assert.equal(displayToBaseUnits("0.000001"), "1");
  });
});
