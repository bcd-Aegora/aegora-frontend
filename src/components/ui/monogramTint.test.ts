import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { TINTS, tintFor } from "./monogramTint";

describe("tintFor", () => {
  it("gives the same id the same tint every time", () => {
    assert.equal(tintFor("cmwc5ybzw009zagvi399tox23"), tintFor("cmwc5ybzw009zagvi399tox23"));
  });

  it("only returns known tints and spreads ids across all of them", () => {
    const seen = new Set(Array.from({ length: 60 }, (_, i) => tintFor(`agt_${i}`)));
    for (const tint of seen) assert.ok(TINTS.includes(tint));
    assert.equal(seen.size, TINTS.length);
  });
});
