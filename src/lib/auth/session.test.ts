import assert from "node:assert/strict";
import test from "node:test";
import { decodeSession, encodeSession, safeNextPath } from "./session";
import { passwordRules, signInErrors, signUpErrors, validateSignIn, validateSignUp } from "./validation";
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

test("validateSignIn checks the email and that a password was typed", () => {
  assert.equal(validateSignIn({ email: "", password: "x" }), "Enter your work email.");
  assert.equal(validateSignIn({ email: "bad", password: "x" }), "Enter an email like you@company.com.");
  assert.equal(validateSignIn({ email: "a@b.co", password: "" }), "Enter your password.");
});

test("validateSignIn does not apply new-password rules to an existing password", () => {
  assert.equal(validateSignIn({ email: "a@b.co", password: "short" }), null);
});

test("signInErrors reports every failing field at once", () => {
  assert.deepEqual(signInErrors({ email: "", password: "" }), {
    email: "Enter your work email.",
    password: "Enter your password.",
  });
});

test("passwordRules reports each rule separately", () => {
  assert.deepEqual(
    passwordRules("abc").map((rule) => [rule.key, rule.met]),
    [["length", false], ["letter", true], ["number", false]],
  );
});

test("signUpErrors names exactly what a new password still needs", () => {
  const base = { email: "a@b.co", workspace: "Northwind" };
  assert.equal(signUpErrors({ ...base, password: "" }).password, "Choose a password.");
  assert.equal(signUpErrors({ ...base, password: "abcdefghijk" }).password, "Your password still needs a number.");
  assert.equal(
    signUpErrors({ ...base, password: "abc" }).password,
    "Your password still needs 10 or more characters and a number.",
  );
  assert.deepEqual(signUpErrors({ ...base, password: "abcdefghij1" }), {});
});

test("validateSignUp reports the first problem in the order the fields appear", () => {
  assert.equal(
    validateSignUp({ email: "bad", password: "", workspace: "N" }),
    "Name your workspace with at least 2 characters.",
  );
  assert.equal(validateSignUp({ email: "a@b.co", password: "abcdefghij1", workspace: "Northwind" }), null);
});
