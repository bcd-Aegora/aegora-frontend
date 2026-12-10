import assert from "node:assert/strict";
import test from "node:test";
import { authHref, destinationLabel } from "./destination";

test("destinationLabel names the console page a visitor was headed to", () => {
  assert.equal(destinationLabel("/approvals"), "Approvals");
  assert.equal(destinationLabel("/transactions?tx=txn_0102"), "Payments");
  assert.equal(destinationLabel("/agents/agent_1"), "Agents");
});

test("destinationLabel stays quiet for the default page and unknown paths", () => {
  assert.equal(destinationLabel("/overview"), null);
  assert.equal(destinationLabel("/agentsmith"), null);
  assert.equal(destinationLabel("/does-not-exist"), null);
});

test("authHref carries a destination between sign in and sign up", () => {
  assert.equal(authHref("/signup", "/overview"), "/signup");
  assert.equal(authHref("/signup", "/approvals"), "/signup?next=%2Fapprovals");
  assert.equal(authHref("/login", "/transactions?tx=1"), "/login?next=%2Ftransactions%3Ftx%3D1");
});
