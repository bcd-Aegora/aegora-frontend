import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { currentDemoApprovals, demoApprovalsKey } from "./demoApprovalStore";
import { createDemoApprovals } from "./mockApprovals";

describe("currentDemoApprovals", () => {
  it("returns the saved rows, so decisions made on the Approvals page are seen elsewhere", () => {
    const decided = createDemoApprovals().map((row) => ({ ...row, status: "APPROVED" as const }));
    const rows = currentDemoApprovals(JSON.stringify(decided));
    assert.equal(rows.length, decided.length);
    assert.equal(rows.filter((row) => row.status === "PENDING").length, 0);
  });

  it("falls back to fresh samples when nothing usable is saved", () => {
    const fresh = createDemoApprovals().map((row) => row.id);
    for (const raw of [null, "", "not json", "[]", "{}", JSON.stringify([{ id: "x" }])]) {
      assert.deepEqual(currentDemoApprovals(raw).map((row) => row.id), fresh);
    }
  });

  it("keeps one key per workspace", () => {
    assert.equal(demoApprovalsKey("ws_demo"), "aegora:approvals:demo-v2:ws_demo");
  });
});
