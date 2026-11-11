import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  IDLE_KINDS,
  NEUTRAL_OFFSETS,
  createIdleDirector,
  easeOffsets,
  sampleBehavior,
  type IdleKind,
  type IdleOffsets,
} from "./idleBehaviors";

const TAU = Math.PI * 2;
/** Distance of an angle from the nearest whole turn. */
const turnDistance = (angle: number) => {
  const m = ((angle % TAU) + TAU) % TAU;
  return Math.min(m, TAU - m);
};
const deviation = (o: IdleOffsets) =>
  Math.abs(o.y) +
  Math.abs(1 - o.scaleX) +
  Math.abs(1 - o.scaleY) +
  Math.abs(o.rotX) +
  turnDistance(o.rotY) +
  Math.abs(o.rotZ) +
  Math.abs(o.faceX) +
  Math.abs(1 - o.blink);

/** Deterministic pseudo-random source in [0, 1). */
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

describe("idle behavior curves", () => {
  for (const kind of IDLE_KINDS) {
    it(`${kind} starts and ends neutral`, () => {
      assert.ok(deviation(sampleBehavior(kind, 0)) < 1e-9, "neutral at u=0");
      assert.ok(deviation(sampleBehavior(kind, 1)) < 1e-9, "neutral at u=1");
    });

    it(`${kind} visibly moves in the middle`, () => {
      let peak = 0;
      for (let i = 1; i < 100; i += 1) peak = Math.max(peak, deviation(sampleBehavior(kind, i / 100)));
      assert.ok(peak > 0.05, `peak deviation ${peak} too small`);
    });
  }

  it("keeps blink within a visible-but-open range", () => {
    for (let i = 0; i <= 100; i += 1) {
      const { blink } = sampleBehavior("doubleBlink", i / 100);
      assert.ok(blink >= 0.05 && blink <= 1, `blink ${blink} out of range`);
    }
  });
});

describe("idle director", () => {
  it("stays neutral with intensity 0", () => {
    const director = createIdleDirector(seeded(1));
    for (let i = 0; i < 2000; i += 1) {
      assert.deepEqual(director.update(0.05, 0, false), NEUTRAL_OFFSETS);
      assert.equal(director.kind, null);
    }
  });

  it("stays neutral while suppressed", () => {
    const director = createIdleDirector(seeded(2));
    for (let i = 0; i < 2000; i += 1) {
      assert.deepEqual(director.update(0.05, 1.5, true), NEUTRAL_OFFSETS);
      assert.equal(director.kind, null);
    }
  });

  it("drops an in-flight behavior when suppressed", () => {
    const director = createIdleDirector(() => 0);
    let guard = 0;
    while (director.kind === null && guard++ < 1000) director.update(0.01, 1, false);
    assert.notEqual(director.kind, null, "a behavior should have started");
    assert.deepEqual(director.update(0.01, 1, true), NEUTRAL_OFFSETS);
    assert.equal(director.kind, null);
  });

  it("never repeats a behavior back to back and uses every kind", () => {
    const director = createIdleDirector(seeded(7));
    const started: IdleKind[] = [];
    let previous: IdleKind | null = null;
    for (let i = 0; i < 12000; i += 1) {
      director.update(0.05, 1.5, false);
      if (director.kind !== previous) {
        if (director.kind) started.push(director.kind);
        previous = director.kind;
      }
    }
    assert.ok(started.length >= 20, `only ${started.length} behaviors in 600 s`);
    for (let i = 1; i < started.length; i += 1) assert.notEqual(started[i], started[i - 1]);
    for (const kind of IDLE_KINDS) assert.ok(started.includes(kind), `${kind} never played`);
  });

  it("starts sooner at higher intensity", () => {
    const firstStart = (intensity: number) => {
      const director = createIdleDirector(() => 0); // minimum wait: 1.2 s unscaled
      let t = 0;
      while (director.kind === null && t < 10) {
        director.update(0.01, intensity, false);
        t += 0.01;
      }
      return t;
    };
    const slow = firstStart(1);
    const fast = firstStart(2);
    assert.ok(slow > 1.15 && slow < 1.3, `intensity 1 started at ${slow}`);
    assert.ok(fast > 0.55 && fast < 0.7, `intensity 2 started at ${fast}`);
  });

  it("re-arms the inter-behavior wait after a suppression interrupts a behavior", () => {
    const director = createIdleDirector(() => 0); // minimum wait: 1.2 s
    let guard = 0;
    while (director.kind === null && guard++ < 1000) director.update(0.01, 1, false);
    assert.notEqual(director.kind, null, "a behavior should have started");
    director.update(0.01, 1, true);
    assert.equal(director.kind, null);
    let t = 0;
    while (director.kind === null && t < 10) {
      director.update(0.01, 1, false);
      t += 0.01;
      if (t < 1.1) assert.equal(director.kind, null, `behavior restarted too early at ${t}`);
    }
    assert.ok(t > 1.15 && t < 1.3, `next behavior started at ${t}`);
  });

  it("reset() re-arms the inter-behavior wait", () => {
    const director = createIdleDirector(() => 0);
    let guard = 0;
    while (director.kind === null && guard++ < 1000) director.update(0.01, 1, false);
    assert.notEqual(director.kind, null, "a behavior should have started");
    director.reset();
    let t = 0;
    while (director.kind === null && t < 10) {
      director.update(0.01, 1, false);
      t += 0.01;
      if (t < 1.1) assert.equal(director.kind, null, `behavior restarted too early at ${t}`);
    }
    assert.ok(t > 1.15 && t < 1.3, `next behavior started at ${t}`);
  });

  it("reset() clears the active behavior", () => {
    const director = createIdleDirector(() => 0);
    let guard = 0;
    while (director.kind === null && guard++ < 1000) director.update(0.01, 1, false);
    director.reset();
    assert.equal(director.kind, null);
  });
});

describe("easeOffsets", () => {
  it("moves current toward target without overshooting", () => {
    const current: IdleOffsets = { ...NEUTRAL_OFFSETS };
    const target: IdleOffsets = { ...NEUTRAL_OFFSETS, y: 0.1, scaleY: 0.9 };
    easeOffsets(current, target, 0.5);
    assert.ok(current.y > 0 && current.y < 0.1);
    assert.ok(current.scaleY < 1 && current.scaleY > 0.9);
  });

  it("takes the shortest way around for rotY so a finished spin does not unwind", () => {
    const current: IdleOffsets = { ...NEUTRAL_OFFSETS, rotY: TAU - 0.05 };
    easeOffsets(current, { ...NEUTRAL_OFFSETS, rotY: 0 }, 0.5);
    assert.ok(current.rotY > TAU - 0.05, `rotY went backward to ${current.rotY}`);
  });
});
