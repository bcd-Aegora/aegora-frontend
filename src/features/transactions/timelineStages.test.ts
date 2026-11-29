import test from "node:test";
import assert from "node:assert/strict";
import { groupTimelineByStage } from "./timelineStages";

test("groups review event under REVIEWED stage", () => {
  const groups = groupTimelineByStage([
    { id: "1", kind: "approval", at: "2026-01-01T00:00:00.000Z", label: "Approved by reviewer" },
  ]);
  assert.equal(groups[0]?.stage, "REVIEWED");
});

test("returns non-empty journey stages in their fixed order", () => {
  const groups = groupTimelineByStage([
    { id: "receipt", title: "Receipt", state: "done" },
    { id: "request", title: "Requested", state: "done" },
    { id: "payment", title: "Paid", state: "done" },
    { id: "approval", title: "Approved", state: "done" },
  ]);

  assert.deepEqual(
    groups.map((group) => group.stage),
    ["REQUESTED", "REVIEWED", "SETTLED", "ANCHORED"],
  );
});
