import assert from "node:assert/strict";
import test from "node:test";
import { isSettleable, settleDeadline } from "./settleWindow";

const approved = {
  status: "APPROVED" as const,
  decidedAt: "2026-12-11T09:00:00.000Z",
  amountBaseUnits: "150000",
};

test("an approval is settleable inside the 60-minute window", () => {
  assert.equal(isSettleable(approved, new Date("2026-12-11T09:59:59.000Z")), true);
});

test("an approval stops being settleable at 60 minutes, as the backend does", () => {
  assert.equal(isSettleable(approved, new Date("2026-12-11T10:00:00.000Z")), false);
});

test("only APPROVED requests are settleable", () => {
  const now = new Date("2026-12-11T09:10:00.000Z");
  for (const status of ["PENDING", "REJECTED", "EXPIRED"] as const) {
    assert.equal(isSettleable({ ...approved, status }, now), false);
  }
});

test("without a decision time or base-unit amount there is nothing to settle", () => {
  const now = new Date("2026-12-11T09:10:00.000Z");
  assert.equal(isSettleable({ ...approved, decidedAt: undefined }, now), false);
  assert.equal(isSettleable({ ...approved, amountBaseUnits: undefined }, now), false);
  assert.equal(settleDeadline({ ...approved, decidedAt: "not a date" }), null);
});

test("the deadline is the decision time plus 60 minutes", () => {
  assert.equal(settleDeadline(approved)?.toISOString(), "2026-12-11T10:00:00.000Z");
});
