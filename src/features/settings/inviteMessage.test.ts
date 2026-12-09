import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { inviteMessage, inviteSignInUrl, isValidInviteEmail } from "./inviteMessage";

describe("isValidInviteEmail", () => {
  it("accepts a normal address and trims spaces", () => {
    assert.equal(isValidInviteEmail("  ada@company.com "), true);
  });

  it("rejects missing domain, spaces, and empty input", () => {
    assert.equal(isValidInviteEmail("ada@company"), false);
    assert.equal(isValidInviteEmail("ada smith@company.com"), false);
    assert.equal(isValidInviteEmail(""), false);
  });
});

describe("inviteSignInUrl", () => {
  it("appends the invited overview redirect to a plain login URL", () => {
    assert.equal(
      inviteSignInUrl("https://console.example.com/login"),
      "https://console.example.com/login?next=%2Foverview%3Finvited%3D1",
    );
  });

  it("preserves existing query parameters on the login URL", () => {
    assert.equal(
      inviteSignInUrl("https://console.example.com/login?org=northwind"),
      "https://console.example.com/login?org=northwind&next=%2Foverview%3Finvited%3D1",
    );
  });
});

describe("inviteMessage", () => {
  it("names the workspace, role, invite-aware sign-in address, and lowercase email", () => {
    const text = inviteMessage({
      workspaceName: "Northwind finance",
      email: " Ada@Company.com ",
      roleLabel: "Finance admin",
      signInUrl: "https://console.example.com/login",
    });
    assert.match(text, /"Northwind finance" on Aegora as Finance admin/);
    assert.match(
      text,
      /Sign in at https:\/\/console\.example\.com\/login\?next=%2Foverview%3Finvited%3D1 using ada@company\.com/,
    );
  });
});
