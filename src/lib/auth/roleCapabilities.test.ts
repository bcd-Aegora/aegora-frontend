import assert from "node:assert/strict";
import test from "node:test";
import { can, permissionsFor, WorkspacePermissions } from "./permissions";
import { describeRole, PERMISSION_COPY, ROLE_ORDER } from "./roleCapabilities";

test("only owner and admin may stop payments", () => {
  assert.equal(can("owner", WorkspacePermissions.INCIDENTS_WRITE), true);
  assert.equal(can("admin", WorkspacePermissions.INCIDENTS_WRITE), true);
  assert.equal(can("developer", WorkspacePermissions.INCIDENTS_WRITE), false);
  assert.equal(can("reviewer", WorkspacePermissions.INCIDENTS_WRITE), false);
});

test("every role's abilities come from its permissions, one line each", () => {
  for (const role of ROLE_ORDER) {
    const described = describeRole(role);
    assert.deepEqual(
      described.abilities,
      permissionsFor(role).map((permission) => PERMISSION_COPY[permission]),
    );
  }
});

test("roles are listed in a fixed order with their console labels", () => {
  assert.deepEqual(ROLE_ORDER, ["owner", "admin", "developer", "reviewer"]);
  assert.equal(describeRole("admin").label, "Finance admin");
});

test("the stop ability is described only for roles that have it", () => {
  const stop = PERMISSION_COPY[WorkspacePermissions.INCIDENTS_WRITE];
  assert.ok(describeRole("owner").abilities.includes(stop));
  assert.ok(!describeRole("reviewer").abilities.includes(stop));
});
