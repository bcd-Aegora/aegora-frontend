import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  isInviteArrival,
  suggestWorkspaceNameFromEmail,
  validateWorkspaceName,
  WORKSPACE_NAME_MAX_LENGTH,
} from "./workspaceNameSuggestion";

describe("suggestWorkspaceNameFromEmail", () => {
  it("formats a simple work domain into title case", () => {
    assert.equal(suggestWorkspaceNameFromEmail("ada@northwind.io"), "Northwind");
  });

  it("splits hyphenated and underscored work domains into readable words", () => {
    assert.equal(suggestWorkspaceNameFromEmail("ops@northwind-labs.ai"), "Northwind Labs");
    assert.equal(suggestWorkspaceNameFromEmail("ops@cobalt_treasury.com"), "Cobalt Treasury");
  });

  it("handles common two-part country TLDs", () => {
    assert.equal(suggestWorkspaceNameFromEmail("finance@acme.co.uk"), "Acme");
    assert.equal(suggestWorkspaceNameFromEmail("finance@harbor-pay.com.au"), "Harbor Pay");
  });

  it("returns null for consumer email providers", () => {
    assert.equal(suggestWorkspaceNameFromEmail("ada@gmail.com"), null);
    assert.equal(suggestWorkspaceNameFromEmail("ada@outlook.com"), null);
    assert.equal(suggestWorkspaceNameFromEmail("ada@icloud.com"), null);
    assert.equal(suggestWorkspaceNameFromEmail("ada@proton.me"), null);
  });

  it("returns null for malformed addresses", () => {
    assert.equal(suggestWorkspaceNameFromEmail(""), null);
    assert.equal(suggestWorkspaceNameFromEmail("not-an-email"), null);
    assert.equal(suggestWorkspaceNameFromEmail("ada@localhost"), null);
  });
});

describe("validateWorkspaceName", () => {
  it("accepts and trims a valid name", () => {
    assert.deepEqual(validateWorkspaceName("  Northwind Finance  "), {
      ok: true,
      value: "Northwind Finance",
    });
  });

  it("rejects empty or whitespace-only input", () => {
    const result = validateWorkspaceName("   ");
    assert.equal(result.ok, false);
  });

  it("rejects single-character names", () => {
    const result = validateWorkspaceName("A");
    assert.equal(result.ok, false);
  });

  it("rejects names exceeding the max length", () => {
    const result = validateWorkspaceName("a".repeat(WORKSPACE_NAME_MAX_LENGTH + 1));
    assert.equal(result.ok, false);
  });
});

describe("isInviteArrival", () => {
  it("returns true for 1 or true", () => {
    assert.equal(isInviteArrival("1"), true);
    assert.equal(isInviteArrival("true"), true);
  });

  it("returns false for null, undefined, or other values", () => {
    assert.equal(isInviteArrival(null), false);
    assert.equal(isInviteArrival(undefined), false);
    assert.equal(isInviteArrival("0"), false);
    assert.equal(isInviteArrival(""), false);
  });
});
