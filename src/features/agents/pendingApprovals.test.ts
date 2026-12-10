import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { awaitingFor, countPending, pendingFor, readyPending, waitingLabel } from "./pendingApprovals";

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
    assert.equal(pendingFor(readyPending(rows), "a"), 2);
    assert.equal(pendingFor(readyPending(rows), "z"), 0);
  });

  it("words one and many", () => {
    assert.equal(waitingLabel(1), "1 payment waiting");
    assert.equal(waitingLabel(3), "3 payments waiting");
  });
  it("sums the money waiting for one agent in one asset", () => {
    const state = readyPending([
      { agentId: "a", status: "PENDING", amount: "4.00", asset: "USDC" },
      { agentId: "a", status: "PENDING", amount: "2.50", asset: "USDC" },
      { agentId: "a", status: "PENDING", amount: "99.00", asset: "EURC" },
      { agentId: "a", status: "APPROVED", amount: "50.00", asset: "USDC" },
    ]);
    assert.equal(awaitingFor(state, "a", "USDC"), 6.5);
    assert.equal(awaitingFor(state, "a", "EURC"), 99);
    assert.equal(awaitingFor(state, "a", "DAI"), 0);
    assert.equal(pendingFor(state, "a"), 3);
  });

  it("says unknown until the list is loaded", () => {
    assert.equal(awaitingFor({ kind: "loading" }, "a", "USDC"), null);
    assert.equal(awaitingFor(undefined, "a", "USDC"), null);
  });
});
