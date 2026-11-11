import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { rectQuad, type Quad } from "./quad";
import {
  DOLLY,
  heroFrame,
  isNavDark,
  nextReadyShown,
  portalQuadAt,
  readyOpacity,
  scrollFrame,
  yawQuad,
} from "./scroll";

const near = (a: number, b: number, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} !~ ${b}`);

describe("portal-story scroll maths", () => {
  it("is at rest at p = 0", () => {
    const f = scrollFrame(0);
    assert.equal(f.dolly, 1);
    assert.equal(f.turn, 0);
    assert.equal(f.grow, 0);
    assert.equal(f.rim, 0);
    assert.equal(f.light, 1);
    assert.deepEqual(heroFrame(0), { yPercent: -0, opacity: 1 });
  });

  it("dollies in by DOLLY and finishes turn/grow", () => {
    const f = scrollFrame(1);
    near(f.dolly, 1 + DOLLY);
    assert.equal(f.turn, 1);
    assert.equal(f.grow, 1);
    assert.equal(f.fill, 1);
    assert.equal(f.light, 0);
  });

  it("turn spans 0..0.45 and grow spans 0.5..0.82 (cubed)", () => {
    assert.equal(scrollFrame(0.45).turn, 1);
    assert.equal(scrollFrame(0.5).grow, 0);
    assert.equal(scrollFrame(0.82).grow, 1);
    near(scrollFrame(0.66).grow, 0.5 ** 3);
  });

  it("ready fades in around 0.8 and nav goes dark at 0.76", () => {
    assert.equal(readyOpacity(0.7), 0);
    assert.ok(readyOpacity(0.83) > 0 && readyOpacity(0.83) < 1);
    assert.equal(readyOpacity(0.9), 1);
    assert.equal(isNavDark(0.759), false);
    assert.equal(isNavDark(0.76), true);
  });

  it("M4 hooks use hysteresis (play >= 0.8, reverse < 0.74)", () => {
    assert.equal(nextReadyShown(false, 0.79), false);
    assert.equal(nextReadyShown(false, 0.8), true);
    assert.equal(nextReadyShown(true, 0.76), true);
    assert.equal(nextReadyShown(true, 0.74), true);
    assert.equal(nextReadyShown(true, 0.739), false);
  });

  it("yaw 0 leaves a quad unchanged and a yaw narrows one side", () => {
    const q = rectQuad(100, 100, 40, 80);
    const same = yawQuad(q, 0);
    q.forEach((p, i) => {
      near(same[i].x, p.x);
      near(same[i].y, p.y);
    });
    const turned = yawQuad(q, 0.3);
    const leftH = turned[3].y - turned[0].y;
    const rightH = turned[2].y - turned[1].y;
    assert.notEqual(leftH, rightH);
  });

  it("portal quad is the rest quad at p = 0 and covers the viewport once grown", () => {
    const rest: Quad = rectQuad(645, 365, 200, 500);
    const view = { boxW: 1280, boxH: 720, vw: 1440, vh: 900 };
    const start = portalQuadAt(rest, view, scrollFrame(0));
    start.forEach((p, i) => {
      near(p.x, rest[i].x);
      near(p.y, rest[i].y);
    });

    const f = scrollFrame(1);
    const end = portalQuadAt(rest, view, f);
    const left = Math.min(...end.map((p) => p.x));
    const right = Math.max(...end.map((p) => p.x));
    const top = Math.min(...end.map((p) => p.y));
    const bottom = Math.max(...end.map((p) => p.y));
    // The box is dolly-scaled about its centre; map back to viewport space.
    const toView = (v: number, boxHalf: number, viewHalf: number) =>
      viewHalf + (v - boxHalf) * f.dolly;
    assert.ok(toView(left, 640, 720) <= 0);
    assert.ok(toView(right, 640, 720) >= 1440);
    assert.ok(toView(top, 360, 450) <= 0);
    assert.ok(toView(bottom, 360, 450) >= 900);
  });
});

describe("portal-story rectifyQuad", () => {
  it("squares a trapezoid to its centre and mean size, and leaves a rectangle unchanged", async () => {
    const { rectifyQuad } = await import("./scroll");
    const trapezoid: Quad = [
      { x: 700, y: 149 },
      { x: 889, y: 91 },
      { x: 889, y: 688 },
      { x: 700, y: 676 },
    ];
    const flat = rectifyQuad(trapezoid);
    assert.equal(flat[0].y, flat[1].y);
    assert.equal(flat[2].y, flat[3].y);
    assert.equal(flat[0].x, flat[3].x);
    assert.equal(flat[1].x, flat[2].x);
    const rect = rectQuad(100, 100, 40, 80);
    assert.deepEqual(rectifyQuad(rect), rect);
  });
});


describe("portal-story letterbox", () => {
  it("is open at rest, closed at the verdict beat, and open again before the grow", async () => {
    const { letterbox } = await import("./scroll");
    assert.equal(letterbox(0), 0);
    assert.equal(letterbox(0.45), 1);
    assert.equal(letterbox(0.7), 0);
  });
});
