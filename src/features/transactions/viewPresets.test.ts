import test from "node:test";
import assert from "node:assert/strict";
import { applyTxPreset } from "./viewPresets";

test("NEEDS_ACTION preset narrows to review/held outcomes", () => {
  const state = applyTxPreset("NEEDS_ACTION");
  assert.deepEqual(state, {
    filter: "REVIEW",
    outcome: "HELD",
    sort: "NEWEST",
    query: "",
  });
});

test("EXPIRING_SOON preset puts the oldest held reviews first", () => {
  assert.deepEqual(applyTxPreset("EXPIRING_SOON"), {
    filter: "REVIEW",
    outcome: "HELD",
    sort: "OLDEST",
    query: "",
  });
});

test("HIGH_RISK preset shows the highest amounts first", () => {
  assert.deepEqual(applyTxPreset("HIGH_RISK"), {
    filter: "ALL",
    outcome: "ALL",
    sort: "AMOUNT_DESC",
    query: "",
  });
});
