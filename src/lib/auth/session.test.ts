import assert from "node:assert/strict";
import test from "node:test";
import { decodeSession, encodeSession, safeNextPath } from "./session";
import { validateSignIn, validateSignUp } from "./validation";
import type { Session } from "./types";

const sample: Session = {
  userId: "user_demo",
  email: "you@company.com",
  workspaceId: "ws_demo",
  workspaceName: "Northwind finance",
  role: "owner",
};

test("safeNextPath accepts relative app paths", () => {
  assert.equal(safeNextPath("/agents"), "/agents");
  assert.equal(safeNextPath("/overview?x=1"), "/overview?x=1");
});

test("safeNextPath rejects open redirects", () => {
  assert.equal(safeNextPath("//evil.com"), "/overview");
  assert.equal(safeNextPath("https://evil.com"), "/overview");
  assert.equal(safeNextPath(""), "/overview");
  assert.equal(safeNextPath(null), "/overview");
});

test("safeNextPath rejects backslash and encoded tricks browsers treat as a host", () => {
  assert.equal(safeNextPath("/\\evil.com"), "/overview");
  assert.equal(safeNextPath("/\\/evil.com"), "/overview");
  assert.equal(safeNextPath("/%2f/evil.com"), "/overview");
  assert.equal(safeNextPath("/overview\\..\\evil"), "/overview");
  assert.equal(safeNextPath("/overview\nSet-Cookie: x=1"), "/overview");
  assert.equal(safeNextPath("/transactions?tx=txn_0102"), "/transactions?tx=txn_0102");
});

test("encode/decode round-trips session", () => {
  assert.deepEqual(decodeSession(encodeSession(sample)), sample);
});

test("decodeSession rejects garbage", () => {
  assert.equal(decodeSession("not-valid"), null);
  assert.equal(decodeSession(undefined), null);
});

test("validateSignIn enforces email and password rules", () => {
  assert.equal(validateSignIn({ email: "bad", password: "abcdefghij1" }), "Use a work email.");
  assert.equal(validateSignIn({ email: "a@b.co", password: "short1a" }), "Password needs 10 characters, a letter, and a number.");
  assert.equal(validateSignIn({ email: "a@b.co", password: "abcdefghij1" }), null);
});

test("validateSignUp requires workspace name", () => {
  assert.equal(
    validateSignUp({ email: "a@b.co", password: "abcdefghij1", workspace: "N" }),
    "Name the workspace.",
  );
  assert.equal(
    validateSignUp({ email: "a@b.co", password: "abcdefghij1", workspace: "Northwind" }),
    null,
  );
});
