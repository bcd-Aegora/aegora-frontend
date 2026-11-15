import assert from "node:assert/strict";
import test from "node:test";
import { pendingFrom } from "./approvalsStore";
import { INITIAL_APPROVALS } from "./mockApprovals";

test("ready exposes only the pending rows", () => {
  const s = pendingFrom(INITIAL_APPROVALS, "ready");
  assert.equal(s.ready, true);
  assert.equal(s.failed, false);
  assert.ok(s.pending.every((r) => r.status === "PENDING"));
});

test("idle and failed never expose rows as pending", () => {
  const idle = pendingFrom(INITIAL_APPROVALS, "idle");
  assert.deepEqual([idle.pending.length, idle.ready, idle.failed], [0, false, false]);
  const failed = pendingFrom(INITIAL_APPROVALS, "failed");
  assert.deepEqual([failed.pending.length, failed.ready, failed.failed], [0, false, true]);
});
