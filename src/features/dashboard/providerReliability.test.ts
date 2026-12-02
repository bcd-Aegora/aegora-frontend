import assert from "node:assert/strict";
import test from "node:test";
import type { Service } from "@/features/providers/types";
import { providerReliability } from "./providerReliability";

function service(partial: Partial<Service> & Pick<Service, "id" | "providerName">): Service {
  return {
    name: "svc",
    category: "data",
    endpoint: "catalog://x",
    price: "—",
    asset: "USDC",
    network: "Base Sepolia",
    verification: "VERIFIED",
    health: "HEALTHY",
    successRate: "—",
    allowed: true,
    settledCount: 0,
    failedCount: 0,
    ...partial,
  };
}

test("rolls settled/failed by provider", () => {
  const rows = providerReliability([
    service({ id: "1", providerName: "Acme", settledCount: 3, failedCount: 1, successRate: "75.0%" }),
    service({ id: "2", providerName: "Acme", settledCount: 1, failedCount: 0, successRate: "100.0%" }),
    service({ id: "3", providerName: "Other", settledCount: 0, failedCount: 0, successRate: "—" }),
  ]);
  assert.equal(rows.length, 2);
  assert.equal(rows[0]?.providerName, "Acme");
  assert.equal(rows[0]?.settled, 4);
  assert.equal(rows[0]?.failed, 1);
  assert.equal(rows[0]?.successRate, "80.0%");
  assert.equal(rows[1]?.successRate, "—");
});

test("marks paused providers as needing attention", () => {
  const rows = providerReliability([
    service({
      id: "1",
      providerName: "Acme",
      apiStatus: "PAUSED",
      health: "DOWN",
    }),
  ]);
  assert.equal(rows[0]?.needsAttention, true);
});
