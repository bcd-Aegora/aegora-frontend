import test from "node:test";
import assert from "node:assert/strict";
import { getConfirmIntro, getConsequenceCopy } from "./consequenceCopy";

test("live reject states no funds move and that the reason is recorded", () => {
  const text = getConsequenceCopy({ demo: false, policyVersion: 3, decision: "REJECTED" });
  assert.match(text, /no funds move/i);
  assert.match(text, /audit trail/i);
});

test("demo reject says it is browser-only and never claims an audit record", () => {
  const text = getConsequenceCopy({ demo: true, policyVersion: 3, decision: "REJECTED" });
  assert.match(text, /demo only/i);
  assert.match(text, /browser/i);
  assert.match(text, /no funds move/i);
  assert.doesNotMatch(text, /audit/i);
});

test("approval copy follows demo mode and names the policy version when live", () => {
  assert.match(getConsequenceCopy({ demo: true, policyVersion: 3, decision: "APPROVED" }), /browser/i);
  assert.match(getConsequenceCopy({ demo: false, policyVersion: 3, decision: "APPROVED" }), /policy v3/);
});

test("confirm intro respects demo mode for both decisions", () => {
  const demoReject = getConfirmIntro({ demo: true, policyVersion: 3, decision: "REJECTED" });
  assert.match(demoReject, /browser/i);
  assert.doesNotMatch(demoReject, /agent is told|audit/i);
  assert.match(getConfirmIntro({ demo: false, policyVersion: 3, decision: "REJECTED" }), /audit trail/i);
  assert.match(getConfirmIntro({ demo: true, policyVersion: 3, decision: "APPROVED" }), /browser/i);
});
