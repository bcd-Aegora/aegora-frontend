import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { mapWorkspaceRole } from "./map-workspace-role";

describe("mapWorkspaceRole", () => {
  it("maps Matrix A roles", () => {
    assert.equal(mapWorkspaceRole("OWNER"), "owner");
    assert.equal(mapWorkspaceRole("ADMIN"), "admin");
    assert.equal(mapWorkspaceRole("DEVELOPER"), "developer");
    assert.equal(mapWorkspaceRole("REVIEWER"), "reviewer");
  });

  it("rejects unknown roles", () => {
    assert.equal(mapWorkspaceRole("PLATFORM"), null);
  });
});
