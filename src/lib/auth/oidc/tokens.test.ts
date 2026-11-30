import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  clearOidcCookies,
  decodeOidcMeta,
  encodeOidcMeta,
  OIDC_AT_COOKIE,
  OIDC_META_COOKIE,
  OIDC_RT_COOKIE,
  type CookieStore,
} from "./tokens";

const env = { NODE_ENV: "test", SESSION_SECRET: "unit-test-oidc-secret" } as NodeJS.ProcessEnv;

describe("oidc tokens", () => {
  it("round-trips meta without embedding tokens", async () => {
    const encoded = await encodeOidcMeta(
      { sub: "user_abc", email: "a@example.com", exp: 1_700_000_000 },
      env,
    );
    const decoded = await decodeOidcMeta(encoded, env);
    assert.deepEqual(decoded, {
      sub: "user_abc",
      email: "a@example.com",
      exp: 1_700_000_000,
    });
    assert.ok(!encoded.includes("Bearer"));
  });

  it("rejects tampered meta", async () => {
    const encoded = await encodeOidcMeta({ sub: "user_abc" }, env);
    assert.equal(await decodeOidcMeta(`${encoded}x`, env), null);
  });

  it("clears all oidc cookies", () => {
    const deleted: string[] = [];
    const store: CookieStore = {
      set() {},
      delete(name) {
        deleted.push(name);
      },
      get() {
        return undefined;
      },
    };
    clearOidcCookies(store);
    assert.deepEqual(deleted.sort(), [OIDC_AT_COOKIE, OIDC_META_COOKIE, OIDC_RT_COOKIE].sort());
  });
});
