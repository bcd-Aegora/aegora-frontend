import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { labelLook, orbPose, sealStage } from "./railOrbs";

describe("portal-story orbPose", () => {
  it("allow reaches the gate then continues out the far side in cyan", () => {
    assert.equal(orbPose("allow", 0.3).leg, "in");
    const out = orbPose("allow", 0.8);
    assert.equal(out.leg, "out");
    assert.equal(out.look, "allow");
  });

  it("review holds amber at the gate, then is released in cyan", () => {
    const hold = orbPose("review", 0.65);
    assert.equal(hold.t, 1);
    assert.equal(hold.look, "review");
    assert.equal(orbPose("review", 0.95).look, "allow");
  });

  it("block dissolves at the glass: it grows, turns rose and fades to nothing", () => {
    const early = orbPose("block", 0.6);
    const late = orbPose("block", 0.95);
    assert.equal(early.look, "block");
    assert.ok(late.r > early.r);
    assert.equal(late.opacity, 0);
  });

  it("never leaves an orb partly visible off the rail at the start of a cycle", () => {
    for (const outcome of ["allow", "review", "block"] as const) {
      assert.equal(orbPose(outcome, 0).opacity, 0);
    }
  });

  it("tags each moment at the gate with words, and shows nothing while inbound", () => {
    assert.equal(orbPose("allow", 0.3).tag, 0);
    assert.equal(orbPose("allow", 0.6).label, "Allowed");
    assert.ok(orbPose("allow", 0.6).tag > 0);
    assert.equal(orbPose("review", 0.65).label, "In review");
    assert.equal(orbPose("review", 0.9).label, "Approved");
    assert.equal(orbPose("block", 0.65).label, "Blocked");
    assert.equal(orbPose("block", 0.65).tag, 1);
  });
});

describe("verdict seals", () => {
  it("draws ring, then glyph, then word, and settles the tracking", () => {
    assert.deepEqual(sealStage(0), { ring: 0, glyph: 0, text: 0, spacing: 0.44 });
    const early = sealStage(0.3);
    assert.ok(early.ring > early.glyph && early.glyph > early.text);
    const full = sealStage(1);
    assert.equal(full.ring, 1);
    assert.equal(full.glyph, 1);
    assert.equal(full.text, 1);
    assert.ok(Math.abs(full.spacing - 0.22) < 1e-9);
  });

  it("maps captions to seal looks", () => {
    assert.equal(labelLook("Allowed"), "allow");
    assert.equal(labelLook("Approved"), "allow");
    assert.equal(labelLook("In review"), "review");
    assert.equal(labelLook("Blocked"), "block");
    assert.equal(labelLook(null), "allow");
  });
});
