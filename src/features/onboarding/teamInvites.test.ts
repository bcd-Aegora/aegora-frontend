import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  checkSetupInviteEmail,
  DEFAULT_SETUP_INVITE_ROLE,
  SETUP_INVITE_ROLES,
  setupRoleLabel,
} from "./teamInvites";

const OWNER = "maya.chen@northwind.com";

describe("checkSetupInviteEmail", () => {
  it("asks for an email when the field is blank", () => {
    assert.deepEqual(checkSetupInviteEmail("   ", OWNER, []), {
      ok: false,
      message: "Enter your teammate's work email.",
    });
  });

  it("rejects an address that is not an email", () => {
    const result = checkSetupInviteEmail("sam@northwind", OWNER, []);
    assert.equal(result.ok, false);
  });

  it("rejects the owner's own address regardless of case and spaces", () => {
    const result = checkSetupInviteEmail("  Maya.Chen@Northwind.com ", OWNER, []);
    assert.deepEqual(result, { ok: false, message: "That's your own email. You're already the owner." });
  });

  it("rejects an address already invited in this session", () => {
    const result = checkSetupInviteEmail("SAM@northwind.com", OWNER, ["sam@northwind.com"]);
    assert.deepEqual(result, { ok: false, message: "sam@northwind.com is already on the list." });
  });

  it("returns the trimmed, lower-cased address when valid", () => {
    assert.deepEqual(checkSetupInviteEmail("  Sam.Lee@Northwind.com ", OWNER, ["ana@northwind.com"]), {
      ok: true,
      value: "sam.lee@northwind.com",
    });
  });
});

describe("setup invite roles", () => {
  it("never offers Owner during setup", () => {
    assert.ok(!(SETUP_INVITE_ROLES as readonly string[]).includes("OWNER"));
  });

  it("defaults to a role that is offered", () => {
    assert.ok(SETUP_INVITE_ROLES.includes(DEFAULT_SETUP_INVITE_ROLE));
  });

  it("uses the same labels as the rest of the console", () => {
    assert.equal(setupRoleLabel("ADMIN"), "Finance admin");
    assert.equal(setupRoleLabel("REVIEWER"), "Reviewer");
  });
});
