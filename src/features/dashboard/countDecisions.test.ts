import assert from "node:assert/strict";
import test from "node:test";
import { countDecisions, formatDecisionMix } from "./countDecisions";

test("counts ALLOW REVIEW BLOCK and ignores null", () => {
  const counts = countDecisions([
    { decision: "ALLOW" },
    { decision: "ALLOW" },
    { decision: "REVIEW" },
    { decision: "BLOCK" },
    { decision: null },
  ]);
  assert.deepEqual(counts, { ALLOW: 2, REVIEW: 1, BLOCK: 1, total: 5 });
  assert.equal(formatDecisionMix(counts), "A 2 · R 1 · B 1");
});

test("empty list is zeros", () => {
  assert.deepEqual(countDecisions([]), { ALLOW: 0, REVIEW: 0, BLOCK: 0, total: 0 });
  assert.equal(formatDecisionMix(countDecisions([])), "A 0 · R 0 · B 0");
});
