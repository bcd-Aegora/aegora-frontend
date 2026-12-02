import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { inviteMessage, isValidInviteEmail } from "./inviteMessage";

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

describe("inviteMessage", () => {
  it("names the workspace, role, sign-in address, and lowercase email", () => {
    const text = inviteMessage({
      workspaceName: "Northwind finance",
      email: " Ada@Company.com ",
      roleLabel: "Finance admin",
      signInUrl: "https://console.example.com/login",
    });
    assert.match(text, /"Northwind finance" on Aegora as Finance admin/);
    assert.match(text, /Sign in at https:\/\/console\.example\.com\/login using ada@company\.com/);
  });
});
