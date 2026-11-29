import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_QUERY } from "./serviceListing";
import { applyCatalogPreset, CATALOG_VIEW_PRESET_LABELS, matchesCatalogPreset } from "./catalogPresets";

test("preset labels are honest", () => {
  assert.equal(CATALOG_VIEW_PRESET_LABELS.NEEDS_ATTENTION, "Needs attention");
  assert.equal(CATALOG_VIEW_PRESET_LABELS.PAUSED, "Paused");
  assert.equal(CATALOG_VIEW_PRESET_LABELS.UNCOVERED, "Uncovered");
});

test("NEEDS_ATTENTION preset turns attention on and clears status filters", () => {
  assert.deepEqual(applyCatalogPreset("NEEDS_ATTENTION"), {
    attention: true,
    allowed: "ALL",
    uncovered: false,
  });
});

test("PAUSED preset shows not-allowed rows only", () => {
  assert.deepEqual(applyCatalogPreset("PAUSED"), {
    attention: false,
    allowed: "NOT_ALLOWED",
    uncovered: false,
  });
});

test("UNCOVERED preset uses uncovered filter only", () => {
  assert.deepEqual(applyCatalogPreset("UNCOVERED"), {
    attention: false,
    allowed: "ALL",
    uncovered: true,
  });
});

test("matchesCatalogPreset detects active preset filters", () => {
  const uncoveredQuery = { ...DEFAULT_QUERY, ...applyCatalogPreset("UNCOVERED") };
  assert.equal(matchesCatalogPreset("UNCOVERED", uncoveredQuery), true);
  assert.equal(matchesCatalogPreset("NEEDS_ATTENTION", uncoveredQuery), false);
  assert.equal(matchesCatalogPreset("UNCOVERED", { ...DEFAULT_QUERY, uncovered: true }), true);
});

test("presets do not invent expiry or risk scores", () => {
  const labels = Object.values(CATALOG_VIEW_PRESET_LABELS).join(" ");
  assert.doesNotMatch(labels, /expir|high risk/i);
  void DEFAULT_QUERY;
});