import assert from "node:assert/strict";
import test from "node:test";
import { WorkspacePermissions, can } from "./permissions";

test("Matrix A: owner has write and lifecycle", () => {
  assert.equal(can("owner", WorkspacePermissions.AGENTS_WRITE), true);
  assert.equal(can("owner", WorkspacePermissions.AGENTS_LIFECYCLE), true);
  assert.equal(can("owner", WorkspacePermissions.APPROVALS_DECIDE), true);
});

test("Matrix A: admin cannot mutate agents", () => {
  assert.equal(can("admin", WorkspacePermissions.AGENTS_WRITE), false);
  assert.equal(can("admin", WorkspacePermissions.AGENTS_LIFECYCLE), false);
  assert.equal(can("admin", WorkspacePermissions.POLICIES_WRITE), true);
  assert.equal(can("admin", WorkspacePermissions.APPROVALS_DECIDE), true);
});

test("Matrix A: developer is preflight-oriented", () => {
  assert.equal(can("developer", WorkspacePermissions.PREFLIGHT_RUN), true);
  assert.equal(can("developer", WorkspacePermissions.APPROVALS_READ), false);
  assert.equal(can("developer", WorkspacePermissions.AGENTS_WRITE), false);
});

test("Matrix A: reviewer is read-only", () => {
  assert.equal(can("reviewer", WorkspacePermissions.APPROVALS_READ), true);
  assert.equal(can("reviewer", WorkspacePermissions.PREFLIGHT_RUN), false);
  assert.equal(can("reviewer", WorkspacePermissions.POLICIES_WRITE), false);
  assert.equal(can("reviewer", WorkspacePermissions.PROVIDERS_READ), true);
  assert.equal(can("reviewer", WorkspacePermissions.PROVIDERS_WRITE), false);
});

test("Matrix A: developer can manage providers", () => {
  assert.equal(can("developer", WorkspacePermissions.PROVIDERS_WRITE), true);
  assert.equal(can("developer", WorkspacePermissions.PAYMENTS_EXECUTE), true);
});

test("Matrix A: only owner writes members; everyone can read", () => {
  assert.equal(can("owner", WorkspacePermissions.MEMBERS_WRITE), true);
  assert.equal(can("admin", WorkspacePermissions.MEMBERS_WRITE), false);
  assert.equal(can("developer", WorkspacePermissions.MEMBERS_READ), true);
  assert.equal(can("reviewer", WorkspacePermissions.MEMBERS_READ), true);
});
