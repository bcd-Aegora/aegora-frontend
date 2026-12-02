import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { idpLogoutRedirect } from "./end-session";

describe("idpLogoutRedirect", () => {
  it("uses returnTo for Auth0 v2/logout", () => {
    const url = idpLogoutRedirect(
      "https://tenant.auth0.com/v2/logout",
      "client_abc",
      "http://localhost:3000/login?signedOut=1",
    );
    assert.equal(url.searchParams.get("returnTo"), "http://localhost:3000/login?signedOut=1");
    assert.equal(url.searchParams.get("client_id"), "client_abc");
    assert.equal(url.searchParams.get("post_logout_redirect_uri"), null);
  });

  it("uses post_logout_redirect_uri for standard OIDC end-session", () => {
    const url = idpLogoutRedirect(
      "https://idp.example/oidc/logout",
      "client_abc",
      "http://localhost:3000/login?signedOut=1",
    );
    assert.equal(url.searchParams.get("post_logout_redirect_uri"), "http://localhost:3000/login?signedOut=1");
    assert.equal(url.searchParams.get("client_id"), "client_abc");
    assert.equal(url.searchParams.get("returnTo"), null);
  });
});
