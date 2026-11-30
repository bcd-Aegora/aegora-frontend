import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createOauthState, createPkcePair, decodeOidcTransit, encodeOidcTransit } from "./pkce";

const env = { NODE_ENV: "test", SESSION_SECRET: "unit-test-oidc-secret" } as NodeJS.ProcessEnv;

describe("oidc pkce", () => {
  it("creates an S256 challenge from the verifier", async () => {
    const { verifier, challenge } = await createPkcePair();
    assert.ok(verifier.length > 20);
    assert.ok(challenge.length > 20);
    assert.notEqual(verifier, challenge);
  });

  it("round-trips transit payload and normalizes next", async () => {
    const state = createOauthState();
    const { verifier } = await createPkcePair();
    const encoded = await encodeOidcTransit({ state, verifier, next: "/agents" }, env);
    const decoded = await decodeOidcTransit(encoded, env);
    assert.deepEqual(decoded, { state, verifier, next: "/agents" });
  });

  it("rejects a tampered transit cookie", async () => {
    const state = createOauthState();
    const { verifier } = await createPkcePair();
    const encoded = await encodeOidcTransit({ state, verifier, next: "/overview" }, env);
    const flipped = `${encoded.slice(0, 8)}x${encoded.slice(9)}`;
    assert.equal(await decodeOidcTransit(flipped, env), null);
  });

  it("forces unsafe next paths to the default", async () => {
    const state = createOauthState();
    const { verifier } = await createPkcePair();
    const encoded = await encodeOidcTransit(
      { state, verifier, next: "//evil.example" },
      env,
    );
    const decoded = await decodeOidcTransit(encoded, env);
    assert.equal(decoded?.next, "/overview");
  });
});
