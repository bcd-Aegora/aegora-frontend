import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { describeDelivery } from "./deliveryStatus";

const base = {
  attempts: 1,
  lastError: null,
  nextAttemptAt: null,
};

describe("describeDelivery", () => {
  it("reports a delivered event", () => {
    assert.deepEqual(describeDelivery({ ...base, status: "DELIVERED" }), {
      tone: "success",
      label: "Delivered",
      detail: "1 attempt",
    });
  });

  it("says why a pending delivery is waiting and when it retries", () => {
    assert.deepEqual(
      describeDelivery({
        status: "PENDING",
        attempts: 2,
        lastError: "HTTP 500",
        nextAttemptAt: "2026-12-13T13:05:00.000Z",
      }),
      {
        tone: "warning",
        label: "Retrying",
        detail: "2 attempts · HTTP 500 · next Dec 13, 2026, 1:05 PM UTC",
      },
    );
  });

  it("reports a delivery that gave up", () => {
    assert.deepEqual(
      describeDelivery({ ...base, status: "FAILED", attempts: 6, lastError: "network error" }),
      { tone: "danger", label: "Failed", detail: "6 attempts · network error" },
    );
  });
});
