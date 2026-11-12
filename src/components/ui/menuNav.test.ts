import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { moveIndex, typeaheadIndex } from "./menuNav";

describe("moveIndex", () => {
  it("moves down and wraps to the first item", () => {
    assert.equal(moveIndex(0, "ArrowDown", 4), 1);
    assert.equal(moveIndex(3, "ArrowDown", 4), 0);
  });
  it("moves up and wraps to the last item", () => {
    assert.equal(moveIndex(2, "ArrowUp", 4), 1);
    assert.equal(moveIndex(0, "ArrowUp", 4), 3);
  });
  it("starts at the first item going down and the last going up when nothing is active", () => {
    assert.equal(moveIndex(-1, "ArrowDown", 4), 0);
    assert.equal(moveIndex(-1, "ArrowUp", 4), 3);
  });
  it("jumps to the ends with Home and End", () => {
    assert.equal(moveIndex(2, "Home", 4), 0);
    assert.equal(moveIndex(1, "End", 4), 3);
  });
  it("returns -1 for an empty menu", () => {
    assert.equal(moveIndex(0, "ArrowDown", 0), -1);
  });
});

describe("typeaheadIndex", () => {
  const labels = ["Recently changed", "Name A–Z", "Name Z–A", "Status"];
  it("finds the first label starting with the typed text, ignoring case", () => {
    assert.equal(typeaheadIndex(labels, "s", 0), 3);
    assert.equal(typeaheadIndex(labels, "STAT", 0), 3);
  });
  it("cycles through matches when the same single letter is pressed again", () => {
    assert.equal(typeaheadIndex(labels, "n", 0), 1);
    assert.equal(typeaheadIndex(labels, "n", 1), 2);
    assert.equal(typeaheadIndex(labels, "n", 2), 1);
  });
  it("keeps the current item when a longer prefix still matches it", () => {
    assert.equal(typeaheadIndex(labels, "name z", 1), 2);
    assert.equal(typeaheadIndex(labels, "na", 1), 1);
  });
  it("returns -1 when nothing matches", () => {
    assert.equal(typeaheadIndex(labels, "x", 0), -1);
  });
  it("returns -1 for empty typed text", () => {
    assert.equal(typeaheadIndex(labels, "", 0), -1);
  });
});
