import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { accessTokenHasEmailClaim } from "./token-exchange";

/** Unsigned test JWT: only the payload segment matters for claim reading. */
function jwt(payload: Record<string, unknown>): string {
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
  return `${encode({ alg: "none", typ: "JWT" })}.${encode(payload)}.`;
}

describe("accessTokenHasEmailClaim", () => {
  it("is true when the access token carries a non-empty email", () => {
    assert.equal(accessTokenHasEmailClaim(jwt({ sub: "auth0|1", email: "ada@company.com" })), true);
  });

  it("is false when the email claim is missing or blank", () => {
    assert.equal(accessTokenHasEmailClaim(jwt({ sub: "auth0|1" })), false);
    assert.equal(accessTokenHasEmailClaim(jwt({ sub: "auth0|1", email: "  " })), false);
  });

  it("is false for a value that is not a JWT", () => {
    assert.equal(accessTokenHasEmailClaim("opaque-token"), false);
  });
});
