import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { Transaction } from "@/features/transactions/types";
import { requestsForAgent, summarizeActivity } from "./agentActivity";

const tx = (over: Partial<Transaction> & Pick<Transaction, "id">): Transaction => ({
  correlationId: "cor_x",
  requestedAt: "2026-11-04T10:00:00.000Z",
  agentName: "ResearchBot",
  providerName: "Lumen Reports",
  providerVerified: true,
  serviceName: "Brief",
  amount: "1.00",
  asset: "USDC",
  network: "Base Sepolia",
  decision: "ALLOW",
  reasonCodes: [],
  policyVersion: 1,
  outcome: "SETTLED",
  riskNote: "",
  requestHash: "0x0",
  ...over,
});

describe("requestsForAgent", () => {
  it("keeps only that agent's rows, newest first", () => {
    const rows = [
      tx({ id: "old", requestedAt: "2026-11-01T00:00:00.000Z" }),
      tx({ id: "other", agentName: "OpsCourier" }),
      tx({ id: "new", requestedAt: "2026-11-04T12:00:00.000Z" }),
    ];
    assert.deepEqual(requestsForAgent(rows, "ResearchBot").map((r) => r.id), ["new", "old"]);
  });

  it("returns an empty list for an agent with no requests", () => {
    assert.deepEqual(requestsForAgent([tx({ id: "a" })], "Nobody"), []);
  });
});

describe("summarizeActivity", () => {
  it("separates settled, waiting and stopped, and sums only settled amounts for the day", () => {
    const rows = [
      tx({ id: "1", amount: "2.50" }),
      tx({ id: "2", amount: "1.50", requestedAt: "2026-11-03T09:00:00.000Z" }),
      tx({ id: "3", outcome: "AWAITING_APPROVAL", amount: "9.00" }),
      tx({ id: "4", outcome: "APPROVED_SETTLING", amount: "3.00" }),
      tx({ id: "5", outcome: "REFUSED", amount: "40.00" }),
      tx({ id: "6", outcome: "EXPIRED", amount: "4.00" }),
      tx({ id: "7", outcome: "UNKNOWN_SETTLEMENT", amount: "5.00" }),
    ];
    assert.deepEqual(summarizeActivity(rows, "2026-11-04"), {
      total: 7,
      settled: 2,
      waiting: 2,
      stopped: 2,
      unknown: 1,
      settledOnDay: 2.5,
    });
  });

  it("is all zeros with no requests", () => {
    assert.deepEqual(summarizeActivity([], "2026-11-04"), {
      total: 0,
      settled: 0,
      stopped: 0,
      unknown: 0,
      waiting: 0,
      settledOnDay: 0,
    });
  });
});
