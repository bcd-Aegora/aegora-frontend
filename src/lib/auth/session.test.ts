import assert from "node:assert/strict";
import test from "node:test";
import {
  decodeSession,
  DEV_SESSION_SECRET_FALLBACK,
  encodeSession,
  resolveSessionSecret,
  safeNextPath,
  AUTH_MODE_ERROR,
  OIDC_LOGIN_ERROR,
  SESSION_CONFIG_ERROR,
  SESSION_LIFETIME_MS,
  EXAMPLE_SESSION_SECRET,
  sessionFailureMessage,
  SessionSecretError,
} from "./session";
import { passwordRules, signInErrors, signUpErrors, validateSignIn, validateSignUp } from "./validation";
import type { Session } from "./types";

const sample: Session = {
  kind: "demo",
  userId: "user_demo",
  email: "you@company.com",
  workspaceId: "ws_demo",
  workspaceName: "Northwind finance",
  role: "owner",
};

const testEnv = { NODE_ENV: "test", SESSION_SECRET: "unit-test-session-secret" } as NodeJS.ProcessEnv;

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

test("encode/decode round-trips a signed session", async () => {
  const encoded = await encodeSession(sample, testEnv);
  assert.match(encoded, /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  assert.deepEqual(await decodeSession(encoded, testEnv), sample);
});

test("decodeSession rejects garbage and missing values", async () => {
  assert.equal(await decodeSession("not-valid", testEnv), null);
  assert.equal(await decodeSession(undefined, testEnv), null);
  assert.equal(await decodeSession("", testEnv), null);
});

/** Flip an early base64url char — the last char can be a no-op because of padding bits. */
function flipBase64UrlChar(value: string, index = 0): string {
  const at = Math.min(index, Math.max(0, value.length - 1));
  const next = value[at] === "A" ? "B" : "A";
  return `${value.slice(0, at)}${next}${value.slice(at + 1)}`;
}

test("decodeSession rejects a tampered payload", async () => {
  const encoded = await encodeSession(sample, testEnv);
  const [payload, signature] = encoded.split(".");
  assert.equal(await decodeSession(`${flipBase64UrlChar(payload!)}.${signature}`, testEnv), null);
});

test("decodeSession rejects a tampered signature", async () => {
  const encoded = await encodeSession(sample, testEnv);
  const [payload, signature] = encoded.split(".");
  assert.equal(await decodeSession(`${payload}.${flipBase64UrlChar(signature!)}`, testEnv), null);
});

test("decodeSession rejects legacy unsigned cookies", async () => {
  const legacy = Buffer.from(JSON.stringify(sample), "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  assert.equal(await decodeSession(legacy, testEnv), null);
});

test("resolveSessionSecret fails closed in production when unset", () => {
  assert.throws(
    () => resolveSessionSecret({ NODE_ENV: "production" } as NodeJS.ProcessEnv),
    (error: unknown) => error instanceof SessionSecretError,
  );
});

test("encodeSession fails closed in production when SESSION_SECRET is missing", async () => {
  await assert.rejects(
    () => encodeSession(sample, { NODE_ENV: "production" } as NodeJS.ProcessEnv),
    (error: unknown) => error instanceof SessionSecretError,
  );
});

test("decodeSession returns null in production when SESSION_SECRET is missing", async () => {
  const encoded = await encodeSession(sample, testEnv);
  assert.equal(await decodeSession(encoded, { NODE_ENV: "production" } as NodeJS.ProcessEnv), null);
});

test("development falls back to the documented local secret when unset", async () => {
  const env = { NODE_ENV: "development" } as NodeJS.ProcessEnv;
  assert.equal(resolveSessionSecret(env), DEV_SESSION_SECRET_FALLBACK);
  const encoded = await encodeSession(sample, env);
  assert.deepEqual(await decodeSession(encoded, env), sample);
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
    [
      ["length", false],
      ["letter", true],
      ["number", false],
    ],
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
    validateSignUp({ email: "", password: "abcdefghij1", workspace: "" }),
    "Name your workspace with at least 2 characters.",
  );
});

test("the sign-in page explains known auth failures", () => {
  assert.equal(sessionFailureMessage("session"), SESSION_CONFIG_ERROR);
  assert.equal(sessionFailureMessage("auth_mode"), AUTH_MODE_ERROR);
  assert.equal(sessionFailureMessage("oidc"), OIDC_LOGIN_ERROR);
});

test("the sign-in page ignores any other error code", () => {
  for (const code of [undefined, "", "other", ["session"]]) assert.equal(sessionFailureMessage(code), null);
});

test("production refuses secrets that are public or too short", () => {
  for (const secret of [DEV_SESSION_SECRET_FALLBACK, EXAMPLE_SESSION_SECRET, "x", "a".repeat(31)]) {
    assert.throws(
      () => resolveSessionSecret({ NODE_ENV: "production", SESSION_SECRET: secret } as NodeJS.ProcessEnv),
      (error: unknown) => error instanceof SessionSecretError,
    );
  }
});

test("production accepts a private secret of at least 32 characters", () => {
  const secret = "q7".repeat(16);
  assert.equal(resolveSessionSecret({ NODE_ENV: "production", SESSION_SECRET: secret } as NodeJS.ProcessEnv), secret);
});

test("a session cookie stops working once its lifetime has passed", async () => {
  const issuedAt = Date.parse("2026-11-30T00:00:00Z");
  const encoded = await encodeSession(sample, testEnv, issuedAt);
  assert.deepEqual(await decodeSession(encoded, testEnv, issuedAt + SESSION_LIFETIME_MS - 1), sample);
  assert.equal(await decodeSession(encoded, testEnv, issuedAt + SESSION_LIFETIME_MS), null);
});

test("a correctly signed cookie without an expiry is rejected", async () => {
  const { createHmac } = await import("node:crypto");
  const payload = Buffer.from(JSON.stringify(sample), "utf8");
  const signature = createHmac("sha256", testEnv.SESSION_SECRET!).update(payload).digest("base64url");
  assert.equal(await decodeSession(`${payload.toString("base64url")}.${signature}`, testEnv), null);
});
