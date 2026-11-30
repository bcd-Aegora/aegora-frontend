import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveForwardAuthorization } from "./bff-token";

describe("resolveForwardAuthorization", () => {
  it("forwards the OIDC access token in oidc mode", () => {
    assert.deepEqual(
      resolveForwardAuthorization({
        mode: "oidc",
        oidcAccessToken: "eyJhbGciOi...",
        demoUserId: "user_demo",
      }),
      { type: "bearer", token: "eyJhbGciOi..." },
    );
  });

  it("maps demo sessions to dev subjects", () => {
    assert.deepEqual(
      resolveForwardAuthorization({
        mode: "demo",
        oidcAccessToken: undefined,
        demoUserId: "user_admin",
      }),
      { type: "bearer", token: "dev:user_admin" },
    );
  });

  it("never invents a shared production bearer", () => {
    assert.deepEqual(
      resolveForwardAuthorization({
        mode: "refuse",
        oidcAccessToken: undefined,
        demoUserId: "user_demo",
      }),
      { type: "misconfigured" },
    );
  });

  it("returns unauthenticated when oidc has no access cookie", () => {
    assert.deepEqual(
      resolveForwardAuthorization({
        mode: "oidc",
        oidcAccessToken: "  ",
        demoUserId: undefined,
      }),
      { type: "unauthenticated" },
    );
  });
});
