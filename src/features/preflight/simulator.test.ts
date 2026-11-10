import assert from "node:assert/strict";
import test from "node:test";
import { createDemoEvidence, createDemoPolicy, evaluateIllustrativeIntent, latestDemoEvidence, parseDemoAmount, previewDemoSettlement, reviewDemoEvidence } from "./simulator";

const policy = createDemoPolicy(1, "100", "25");
const intent = { amountCents: 4000, provider: "Demo provider", verified: true };
const snapshot = () => createDemoEvidence("Research assistant", policy, intent, "demo-1", "2026-11-08T00:00:00.000Z");

test("rejects empty, negative, fractional-cent, nonfinite, and oversized amounts", () => {
  for (const value of ["", " ", "-1", "0", "1.001", "NaN", "Infinity", "1e2", "1000000.01"]) assert.throws(() => parseDemoAmount(value));
  assert.equal(parseDemoAmount("0.29"), 29);
  assert.equal(parseDemoAmount("1000000"), 100_000_000);
});

test("rejects inconsistent or malformed policies and intent", () => {
  assert.throws(() => createDemoPolicy(1, "10", "11"));
  assert.throws(() => createDemoPolicy(0, "10", "5"));
  assert.throws(() => evaluateIllustrativeIntent(policy, { ...intent, amountCents: NaN }));
  assert.throws(() => evaluateIllustrativeIntent(policy, { ...intent, provider: " " }));
  assert.throws(() => createDemoEvidence(" ", policy, intent, "demo", "today"));
});

test("block takes precedence over review; all blockers are recorded", () => {
  const result = evaluateIllustrativeIntent(policy, { ...intent, amountCents: 10001, verified: false });
  assert.equal(result.decision, "BLOCK");
  assert.equal(result.reasons.length, 2);
  assert.equal(evaluateIllustrativeIntent(policy, { ...intent, amountCents: 1, verified: false }).decision, "BLOCK");
});

test("threshold and transaction-limit boundaries remain explicit", () => {
  for (const [amountCents, expected] of [[2500, "ALLOW"], [2501, "REVIEW"], [10000, "REVIEW"], [10001, "BLOCK"]] as const) {
    assert.equal(evaluateIllustrativeIntent(policy, { ...intent, amountCents }).decision, expected);
  }
});

test("snapshots copy and freeze inputs, preserving earlier policy versions", () => {
  const mutablePolicy = { ...policy };
  const mutableIntent = { ...intent };
  const evidence = createDemoEvidence("Agent", mutablePolicy, mutableIntent, "demo", "today");
  mutablePolicy.limitCents = 1;
  mutableIntent.amountCents = 1;
  assert.equal(evidence.policy.limitCents, 10000);
  assert.equal(evidence.intent.amountCents, 4000);
  for (const value of [evidence, evidence.policy, evidence.intent, evidence.reasons]) assert.ok(Object.isFrozen(value));
  createDemoPolicy(2, "200", "50");
  assert.equal(evidence.policy.version, 1);
});

test("human decisions append state without converting REVIEW or starting settlement", () => {
  const original = snapshot();
  for (const approved of [true, false]) {
    const reviewed = reviewDemoEvidence(original, approved);
    assert.equal(reviewed.decision, "REVIEW");
    assert.equal(reviewed.settlement, "NOT_STARTED");
    assert.equal(original.review, "AWAITING_HUMAN");
    assert.throws(() => reviewDemoEvidence(reviewed, true));
    assert.throws(() => previewDemoSettlement(reviewed, "PENDING"));
  }
});

test("ALLOW never settles automatically and previews do not mutate evidence", () => {
  const allowed = createDemoEvidence("Agent", policy, { ...intent, amountCents: 1000 }, "demo", "today");
  assert.equal(allowed.settlement, "NOT_STARTED");
  for (const status of ["PENDING", "FAILED", "UNCERTAIN"] as const) {
    assert.equal(previewDemoSettlement(allowed, status).settlement, status);
    assert.equal(allowed.settlement, "NOT_STARTED");
  }
  const blocked = createDemoEvidence("Agent", policy, { ...intent, verified: false }, "demo", "today");
  assert.throws(() => previewDemoSettlement(blocked, "PENDING"));
  assert.throws(() => reviewDemoEvidence(allowed, true));
});

test("resuming a historical snapshot uses the latest request state and cannot review twice", () => {
  const original = snapshot();
  const approved = reviewDemoEvidence(original, true);
  const unrelated = createDemoEvidence("Other agent", policy, intent, "demo-2", "today");
  const history = [original, approved, unrelated];
  const resumed = latestDemoEvidence(history, original.id);
  assert.equal(resumed, approved);
  assert.equal(original.review, "AWAITING_HUMAN");
  assert.throws(() => reviewDemoEvidence(resumed!, false));
  assert.equal(latestDemoEvidence(history, "missing"), undefined);
});
