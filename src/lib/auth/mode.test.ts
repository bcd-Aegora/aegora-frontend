import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  assertDemoAuthAllowed,
  DemoAuthNotAllowedError,
  isDemoAuthAllowed,
  isOidcConfigured,
  resolveAuthMode,
} from "./mode";

const oidcEnv = {
  OIDC_ISSUER: "https://idp.example.com/",
  OIDC_CLIENT_ID: "aegora-console",
  OIDC_CLIENT_SECRET: "secret",
  OIDC_REDIRECT_URI: "http://localhost:3000/auth/callback",
} as const;

describe("auth mode", () => {
  it("is oidc when all four OIDC vars are set", () => {
    const env = { NODE_ENV: "production", ...oidcEnv } as NodeJS.ProcessEnv;
    assert.equal(isOidcConfigured(env), true);
    assert.equal(isDemoAuthAllowed(env), false);
    assert.equal(resolveAuthMode(env), "oidc");
  });

  it("is demo when OIDC is incomplete and not production", () => {
    const env = { NODE_ENV: "development" } as NodeJS.ProcessEnv;
    assert.equal(isOidcConfigured(env), false);
    assert.equal(isDemoAuthAllowed(env), true);
    assert.equal(resolveAuthMode(env), "demo");
  });

  it("refuses when OIDC is incomplete in production", () => {
    const env = { NODE_ENV: "production" } as NodeJS.ProcessEnv;
    assert.equal(isOidcConfigured(env), false);
    assert.equal(isDemoAuthAllowed(env), false);
    assert.equal(resolveAuthMode(env), "refuse");
  });

  it("treats blank OIDC values as unset", () => {
    const env = {
      NODE_ENV: "development",
      OIDC_ISSUER: "  ",
      OIDC_CLIENT_ID: "aegora-console",
      OIDC_CLIENT_SECRET: "secret",
      OIDC_REDIRECT_URI: "http://localhost:3000/auth/callback",
    } as NodeJS.ProcessEnv;
    assert.equal(isOidcConfigured(env), false);
    assert.equal(resolveAuthMode(env), "demo");
  });

  it("assertDemoAuthAllowed fails closed outside demo", () => {
    assert.throws(
      () => assertDemoAuthAllowed({ NODE_ENV: "production" } as NodeJS.ProcessEnv),
      DemoAuthNotAllowedError,
    );
    assert.doesNotThrow(() =>
      assertDemoAuthAllowed({ NODE_ENV: "development" } as NodeJS.ProcessEnv),
    );
  });

  it("AEGORA_FORCE_DEMO prefers demo locally while OIDC stays configured", () => {
    const env = {
      NODE_ENV: "development",
      AEGORA_FORCE_DEMO: "1",
      ...oidcEnv,
    } as NodeJS.ProcessEnv;
    assert.equal(isOidcConfigured(env), true);
    assert.equal(isDemoAuthAllowed(env), true);
    assert.equal(resolveAuthMode(env), "demo");
  });

  it("AEGORA_FORCE_DEMO never wins in production", () => {
    const env = {
      NODE_ENV: "production",
      AEGORA_FORCE_DEMO: "1",
      ...oidcEnv,
    } as NodeJS.ProcessEnv;
    assert.equal(resolveAuthMode(env), "oidc");
    assert.equal(isDemoAuthAllowed(env), false);
  });
});
