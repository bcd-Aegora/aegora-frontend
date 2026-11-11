import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { overviewAeriMood } from "./overviewAeriMood";

const zero = { ALLOW: 0, REVIEW: 0, BLOCK: 0 };

describe("overviewAeriMood", () => {
  it("is calm while approvals are waiting", () => {
    assert.equal(
      overviewAeriMood({
        pendingCount: 2,
        otherAttentionCount: 0,
        decisionCounts: { ...zero, BLOCK: 5 },
      }),
      "calm",
    );
  });

  it("is shut when blocks dominate today's decisions", () => {
    assert.equal(
      overviewAeriMood({
        pendingCount: 0,
        otherAttentionCount: 0,
        decisionCounts: { ALLOW: 1, REVIEW: 0, BLOCK: 3 },
      }),
      "shut",
    );
  });

  it("is calm for paused agents or degraded providers with no queue", () => {
    assert.equal(
      overviewAeriMood({
        pendingCount: 0,
        otherAttentionCount: 1,
        decisionCounts: { ...zero, ALLOW: 2 },
      }),
      "calm",
    );
  });

  it("is idle when nothing has happened", () => {
    assert.equal(
      overviewAeriMood({
        pendingCount: 0,
        otherAttentionCount: 0,
        decisionCounts: zero,
      }),
      "idle",
    );
  });

  it("is happy when the queue is clear and allows lead", () => {
    assert.equal(
      overviewAeriMood({
        pendingCount: 0,
        otherAttentionCount: 0,
        decisionCounts: { ALLOW: 4, REVIEW: 1, BLOCK: 0 },
      }),
      "happy",
    );
  });
});
