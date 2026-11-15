import assert from "node:assert/strict";
import test from "node:test";
import { canOpen } from "./canOpen";

test("owner can open every attention destination", () => {
  for (const href of ["/approvals", "/agents", "/agents/agt_1", "/policies", "/services?q=Acme", "/transactions"]) {
    assert.equal(canOpen("owner", href), true, href);
  }
});

test("developer cannot open approvals", () => {
  assert.equal(canOpen("developer", "/approvals"), false);
  assert.equal(canOpen("developer", "/transactions"), true);
});

test("a query string does not change the route permission", () => {
  assert.equal(canOpen("reviewer", "/services?q=x"), true);
});

test("unknown routes are not linked", () => {
  assert.equal(canOpen("owner", "/somewhere-else"), false);
});

test("Developers is linked only to roles that can run preflight", () => {
  assert.equal(canOpen("developer", "/developers"), true);
  assert.equal(canOpen("owner", "/developers"), true);
  assert.equal(canOpen("reviewer", "/developers"), false);
});
