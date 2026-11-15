import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { effectiveId, isSelectable } from "./selectable";

const items = [
  { id: "a1", status: "ACTIVE" },
  { id: "a2", status: "PAUSED" },
  { id: "a3", status: "REVOKED" },
];

describe("selectable", () => {
  it("accepts only present ACTIVE ids", () => {
    assert.equal(isSelectable(items, "a1"), true);
    assert.equal(isSelectable(items, "a2"), false);
    assert.equal(isSelectable(items, "a3"), false);
    assert.equal(isSelectable(items, "gone"), false);
    assert.equal(isSelectable(items, ""), false);
    assert.equal(isSelectable([], "a1"), false);
  });
  it("clears stale or inactive selections", () => {
    assert.equal(effectiveId(items, "a1"), "a1");
    assert.equal(effectiveId(items, "a2"), "");
    assert.equal(effectiveId(items, "gone"), "");
  });
});
