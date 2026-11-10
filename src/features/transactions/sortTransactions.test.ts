import assert from "node:assert/strict";
import test from "node:test";
import { sortByRequestedAtDesc } from "./sortTransactions";
import type { Transaction } from "./types";

function stub(partial: Pick<Transaction, "id" | "requestedAt">): Transaction {
  return {
    id: partial.id,
    correlationId: "cor",
    requestedAt: partial.requestedAt,
    agentName: "A",
    providerName: "P",
    providerVerified: true,
    serviceName: "S",
    amount: "1.00",
    asset: "USDC",
    network: "Base Sepolia",
    decision: "ALLOW",
    reasonCodes: [],
    policyVersion: 1,
    outcome: "SETTLED",
    riskNote: "",
    requestHash: "0xabc",
  };
}

test("sortByRequestedAtDesc returns newest first without mutating input", () => {
  const a = stub({ id: "a", requestedAt: "2026-11-04T09:00:00.000Z" });
  const b = stub({ id: "b", requestedAt: "2026-11-04T11:00:00.000Z" });
  const c = stub({ id: "c", requestedAt: "2026-11-04T10:00:00.000Z" });
  const input = [a, b, c];
  const sorted = sortByRequestedAtDesc(input);
  assert.deepEqual(
    sorted.map((tx) => tx.id),
    ["b", "c", "a"],
  );
  assert.deepEqual(
    input.map((tx) => tx.id),
    ["a", "b", "c"],
  );
});

test("sortByRequestedAtDesc keeps equal timestamps in original relative order", () => {
  const t = "2026-11-04T10:00:00.000Z";
  const first = stub({ id: "first", requestedAt: t });
  const second = stub({ id: "second", requestedAt: t });
  const sorted = sortByRequestedAtDesc([first, second]);
  assert.deepEqual(
    sorted.map((tx) => tx.id),
    ["first", "second"],
  );
});
