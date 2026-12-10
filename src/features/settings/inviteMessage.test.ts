import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { inviteEmailNotice, inviteMessage, inviteSignInUrl, isValidInviteEmail } from "./inviteMessage";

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

describe("inviteEmailNotice", () => {
  it("confirms a sent invite without promising delivery", () => {
    const notice = inviteEmailNotice("sent", "ada@company.com");
    assert.equal(notice.tone, "success");
    assert.match(notice.title, /emailed to ada@company\.com/);
    assert.match(notice.body, /spam/);
  });

  it("warns when the email failed but the member was still added", () => {
    const notice = inviteEmailNotice("failed", "ada@company.com");
    assert.equal(notice.tone, "warning");
    assert.match(notice.body, /access is saved/);
  });

  it("asks the owner to send it themselves when skipped or unknown", () => {
    for (const outcome of ["skipped", undefined] as const) {
      const notice = inviteEmailNotice(outcome, "ada@company.com");
      assert.equal(notice.tone, "neutral");
      assert.match(notice.body, /did not email/);
    }
  });
});
