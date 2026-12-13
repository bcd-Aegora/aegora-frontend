import assert from "node:assert/strict";
import { test } from "node:test";
import { preflightStep } from "./preflightStep";

test("before a send, the first step is current", () => {
  assert.equal(preflightStep({ status: "idle" }), 0);
});

test("a send that failed goes back to the first step", () => {
  assert.equal(preflightStep({ status: "failed" }), 0);
});

test("while sending and for a decision that cannot be settled, the decision step is current", () => {
  assert.equal(preflightStep({ status: "sending" }), 1);
  assert.equal(preflightStep({ status: "done", decision: "REVIEW", settled: false }), 1);
  assert.equal(preflightStep({ status: "done", decision: "DENY", settled: false }), 1);
});

test("an allowed payment is waiting on the settle step", () => {
  assert.equal(preflightStep({ status: "done", decision: "ALLOW", settled: false }), 2);
});

test("a settled payment completes every step", () => {
  assert.equal(preflightStep({ status: "done", decision: "ALLOW", settled: true }), 3);
});
