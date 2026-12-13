import assert from "node:assert/strict";
import test from "node:test";
import { preflightSummary } from "./preflightSummary";

const backend = "APPROVAL_REQUIRED. Trust: admin=yes, ownership=bound, settled=4, failed=0";

test("keeps the trust evidence after the readable reason", () => {
  assert.equal(
    preflightSummary(backend, ["A person must decide."]),
    "A person must decide. Trust: admin=yes, ownership=bound, settled=4, failed=0",
  );
});

test("shows only the reason when the decision has no trust evidence", () => {
  assert.equal(preflightSummary("APPROVAL_REQUIRED", ["A person must decide."]), "A person must decide.");
});

test("keeps the backend summary when there is no reason to show", () => {
  assert.equal(preflightSummary(backend, []), backend);
});
