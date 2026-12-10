import assert from "node:assert/strict";
import { test } from "node:test";
import {
  isAtWorkspaceLimit,
  workspaceLimitMessage,
  workspaceQuotaLine,
  workspaceRoleLabel,
} from "./workspaceQuota";

test("is at the limit only once owned reaches it", () => {
  assert.equal(isAtWorkspaceLimit({ owned: 9, limit: 10 }), false);
  assert.equal(isAtWorkspaceLimit({ owned: 10, limit: 10 }), true);
  assert.equal(isAtWorkspaceLimit({ owned: 12, limit: 10 }), true);
});

test("states the count against the limit", () => {
  assert.equal(workspaceQuotaLine({ owned: 2, limit: 10 }), "You own 2 of 10 workspaces.");
});

test("matches the backend limit message, singular and plural", () => {
  assert.equal(
    workspaceLimitMessage({ owned: 10, limit: 10 }),
    "You own 10 workspaces, the most allowed. Contact support to raise the limit.",
  );
  assert.equal(
    workspaceLimitMessage({ owned: 1, limit: 1 }),
    "You own 1 workspace, the most allowed. Contact support to raise the limit.",
  );
});

test("labels every workspace role", () => {
  assert.equal(workspaceRoleLabel("OWNER"), "Owner");
  assert.equal(workspaceRoleLabel("ADMIN"), "Admin");
  assert.equal(workspaceRoleLabel("DEVELOPER"), "Developer");
  assert.equal(workspaceRoleLabel("REVIEWER"), "Reviewer");
});
