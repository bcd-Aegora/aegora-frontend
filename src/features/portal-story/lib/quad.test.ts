import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { segment, rectQuad, lerpQuad, scaleQuad, inOut, quadToMatrix3d } from "./quad";

describe("portal-story quad", () => {
  it("clamps segment progress to 0..1", () => {
    assert.equal(segment(0.1, 0.2, 0.4), 0);
    assert.equal(segment(0.3, 0.2, 0.4), (0.3 - 0.2) / (0.4 - 0.2));
    assert.equal(segment(0.9, 0.2, 0.4), 1);
  });

  it("builds a centered upright rectangle", () => {
    const q = rectQuad(100, 100, 40, 80);
    assert.deepEqual(q[0], { x: 80, y: 60 });
    assert.deepEqual(q[2], { x: 120, y: 140 });
  });

  it("lerps and scales quads", () => {
    const a = rectQuad(0, 0, 2, 2);
    const b = rectQuad(10, 10, 2, 2);
    const mid = lerpQuad(a, b, 0.5);
    assert.equal(mid[0].x, 4);
    const scaled = scaleQuad(a, { x: 0, y: 0 }, 2);
    assert.deepEqual(scaled[1], { x: 2, y: -2 });
  });

  it("inOut is 0 at 0, 1 at 1, 0.5 at 0.5", () => {
    assert.equal(inOut(0), 0);
    assert.equal(inOut(1), 1);
    assert.equal(inOut(0.5), 0.5);
  });

  it("quadToMatrix3d returns matrix3d(...) with 16 numbers", () => {
    const m = quadToMatrix3d(100, 200, rectQuad(50, 100, 100, 200));
    assert.match(m, /^matrix3d\(/);
    assert.equal(m.slice(9, -1).split(",").length, 16);
  });
});
