import assert from "node:assert/strict";
import test from "node:test";
import { countDecisions, decisionFigure, formatDecisionMix, fromApiDecisionCounts } from "./countDecisions";

test("counts ALLOW REVIEW BLOCK and ignores null", () => {
  const counts = countDecisions([
    { decision: "ALLOW" },
    { decision: "ALLOW" },
    { decision: "REVIEW" },
    { decision: "BLOCK" },
    { decision: null },
  ]);
  assert.deepEqual(counts, { ALLOW: 2, REVIEW: 1, BLOCK: 1, total: 5 });
  assert.equal(formatDecisionMix(counts), "A\u00a02 · R\u00a01 · B\u00a01");
});

test("empty list is zeros", () => {
  assert.deepEqual(countDecisions([]), { ALLOW: 0, REVIEW: 0, BLOCK: 0, total: 0 });
  assert.equal(formatDecisionMix(countDecisions([])), "A\u00a00 · R\u00a00 · B\u00a00");
});

test("API counts keep blocked requests", () => {
  const counts = fromApiDecisionCounts({ day: "2026-11-30", allow: 1, review: 2, block: 3, total: 6 });
  assert.deepEqual(counts, { ALLOW: 1, REVIEW: 2, BLOCK: 3, total: 6 });
  assert.deepEqual(decisionFigure(counts), { label: "Decisions today (6)", value: "A\u00a01 · R\u00a02 · B\u00a03" });
});

test("counts that did not load show a dash, not zeros", () => {
  assert.deepEqual(decisionFigure(null), { label: "Decisions today", value: "—" });
});
