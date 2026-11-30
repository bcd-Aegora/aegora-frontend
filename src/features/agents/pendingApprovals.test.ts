import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { countPending, pendingFor, waitingLabel } from "./pendingApprovals";

const rows = [
  { agentId: "a", status: "PENDING" },
  { agentId: "a", status: "PENDING" },
  { agentId: "a", status: "APPROVED" },
  { agentId: "b", status: "EXPIRED" },
  { status: "PENDING" },
];

describe("waiting approvals", () => {
  it("counts only pending rows, per agent", () => {
    const counts = countPending(rows);
    assert.equal(counts.get("a"), 2);
    assert.equal(counts.has("b"), false);
    assert.equal(counts.size, 1);
  });

  it("gives zero until loaded, after a failure and for an unknown agent", () => {
    assert.equal(pendingFor(undefined, "a"), 0);
    assert.equal(pendingFor({ kind: "loading" }, "a"), 0);
    assert.equal(pendingFor({ kind: "failed" }, "a"), 0);
    assert.equal(pendingFor({ kind: "ready", byAgent: countPending(rows) }, "a"), 2);
    assert.equal(pendingFor({ kind: "ready", byAgent: countPending(rows) }, "z"), 0);
  });

  it("words one and many", () => {
    assert.equal(waitingLabel(1), "1 payment waiting");
    assert.equal(waitingLabel(3), "3 payments waiting");
  });
});
