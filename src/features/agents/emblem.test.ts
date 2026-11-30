import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { SHAPES, emblemFor } from "./emblem";

describe("emblemFor", () => {
  it("gives the same id the same emblem every time", () => {
    assert.deepEqual(emblemFor("cmwc5ybzw009zagvi399tox23"), emblemFor("cmwc5ybzw009zagvi399tox23"));
  });

  it("uses all six shapes and mixes them with the four tints", () => {
    const all = Array.from({ length: 500 }, (_, i) => emblemFor(`agt_${i}`));
    assert.equal(new Set(all.map((e) => e.shape)).size, SHAPES.length);
    assert.equal(SHAPES.length, 6);
    assert.ok(new Set(all.map((e) => `${e.shape}-${e.tint}`)).size >= 20);
  });
});
