import assert from "node:assert/strict";
import test from "node:test";
import { chartCeiling, formatTick } from "./chartScale";

test("amounts below 1 scale to themselves, not to 1", () => {
  assert.equal(formatTick(chartCeiling([0.05, 0.15])), "0.2");
  assert.equal(formatTick(chartCeiling([0.05])), "0.05");
});

test("larger amounts round up to 1, 2 or 5 times a power of ten", () => {
  assert.equal(chartCeiling([1]), 1);
  assert.equal(chartCeiling([4.2]), 5);
  assert.equal(chartCeiling([12]), 20);
  assert.equal(chartCeiling([730]), 1000);
});

test("nothing to plot falls back to 1", () => {
  assert.equal(chartCeiling([]), 1);
  assert.equal(chartCeiling([0]), 1);
});

test("the halfway tick keeps its precision", () => {
  assert.equal(formatTick(chartCeiling([0.04]) / 2), "0.025");
});
