import assert from "node:assert/strict";
import test from "node:test";
import { lifecycleDescription, lifecycleLabel, lifecycleStateKind } from "./lifecycleStatus";

test("lifecycleLabel maps allowed to Active/Paused", () => {
  assert.equal(lifecycleLabel({ allowed: true }), "Active");
  assert.equal(lifecycleLabel({ allowed: false }), "Paused");
});

test("lifecycleStateKind uses success for Active and warning for Paused", () => {
  assert.equal(lifecycleStateKind({ allowed: true }), "success");
  assert.equal(lifecycleStateKind({ allowed: false }), "warning");
});

test("lifecycleDescription states settle impact", () => {
  assert.match(lifecycleDescription({ allowed: true }), /Spending rules/i);
  assert.match(lifecycleDescription({ allowed: false }), /will not use/i);
});