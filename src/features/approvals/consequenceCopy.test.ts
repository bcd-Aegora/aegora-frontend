import test from "node:test";
import assert from "node:assert/strict";
import { getConsequenceCopy } from "./consequenceCopy";

test("reject consequence always states no funds move", () => {
  const text = getConsequenceCopy({ demo: false, policyVersion: 3, decision: "REJECTED" });
  assert.match(text, /no funds move/i);
});