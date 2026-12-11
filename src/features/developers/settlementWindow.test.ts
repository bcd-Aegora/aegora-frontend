import assert from "node:assert/strict";
import test from "node:test";
import {
  ALLOW_SETTLEMENT_WINDOW_MS,
  getAllowSettlementExpiry,
  isAllowSettlementExpired,
} from "./settlementWindow";

const evaluatedAt = "2026-12-11T07:18:10.000Z";
const evaluatedAtMs = Date.parse(evaluatedAt);

test("allows settlement only before the 15-minute expiry", () => {
  assert.equal(getAllowSettlementExpiry(evaluatedAt), evaluatedAtMs + ALLOW_SETTLEMENT_WINDOW_MS);
  assert.equal(isAllowSettlementExpired(evaluatedAt, evaluatedAtMs + ALLOW_SETTLEMENT_WINDOW_MS - 1), false);
  assert.equal(isAllowSettlementExpired(evaluatedAt, evaluatedAtMs + ALLOW_SETTLEMENT_WINDOW_MS), true);
});

test("fails closed when the Preflight timestamp is invalid", () => {
  assert.equal(getAllowSettlementExpiry("not-a-date"), null);
  assert.equal(isAllowSettlementExpired("not-a-date", evaluatedAtMs), true);
});
