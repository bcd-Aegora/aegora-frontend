import assert from "node:assert/strict";
import test from "node:test";
import {
  isRevoked,
  lifecycleBadgeTone,
  lifecycleDescription,
  lifecycleLabel,
  lifecycleStateKind,
} from "./lifecycleStatus";

test("lifecycleLabel maps allowed to Active/Paused when apiStatus is absent", () => {
  assert.equal(lifecycleLabel({ allowed: true }), "Active");
  assert.equal(lifecycleLabel({ allowed: false }), "Paused");
});

test("lifecycleLabel uses Revoked when apiStatus is REVOKED", () => {
  assert.equal(lifecycleLabel({ allowed: false, apiStatus: "REVOKED" }), "Revoked");
  assert.equal(lifecycleLabel({ allowed: true, apiStatus: "REVOKED" }), "Revoked");
});

test("lifecycleStateKind uses dependency for revoked and success/warning otherwise", () => {
  assert.equal(lifecycleStateKind({ allowed: true }), "success");
  assert.equal(lifecycleStateKind({ allowed: false }), "warning");
  assert.equal(lifecycleStateKind({ allowed: false, apiStatus: "REVOKED" }), "dependency");
});

test("lifecycleBadgeTone distinguishes revoked from paused", () => {
  assert.equal(lifecycleBadgeTone({ allowed: true }), "success");
  assert.equal(lifecycleBadgeTone({ allowed: false }), "neutral");
  assert.equal(lifecycleBadgeTone({ allowed: false, apiStatus: "REVOKED" }), "danger");
});

test("isRevoked is true only for REVOKED apiStatus", () => {
  assert.equal(isRevoked({ apiStatus: "REVOKED" }), true);
  assert.equal(isRevoked({ apiStatus: "PAUSED" }), false);
  assert.equal(isRevoked({}), false);
});

test("lifecycleDescription states settle impact", () => {
  assert.match(lifecycleDescription({ allowed: true }), /Spending rules/i);
  assert.match(lifecycleDescription({ allowed: false }), /will not use/i);
  assert.match(lifecycleDescription({ allowed: false, apiStatus: "REVOKED" }), /revoked/i);
});