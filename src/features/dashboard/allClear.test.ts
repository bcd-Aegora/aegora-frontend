import assert from "node:assert/strict";
import test from "node:test";
import { canClaimAllClear } from "./allClear";

const ok = { incidentsReady: true, approvalsReady: true, ledgerReady: true, policyFailures: 0 };

test("all inputs ready and no policy failures may claim all clear", () => {
  assert.equal(canClaimAllClear(ok), true);
});

test("any input that is not ready blocks the claim", () => {
  assert.equal(canClaimAllClear({ ...ok, incidentsReady: false }), false);
  assert.equal(canClaimAllClear({ ...ok, approvalsReady: false }), false);
  assert.equal(canClaimAllClear({ ...ok, ledgerReady: false }), false);
});

test("a policy load failure blocks the claim", () => {
  assert.equal(canClaimAllClear({ ...ok, policyFailures: 1 }), false);
});
