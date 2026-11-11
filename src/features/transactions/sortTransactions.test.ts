import assert from "node:assert/strict";
import test from "node:test";
import { sortByRequestedAtDesc, sortTransactions } from "./sortTransactions";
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

test("sortTransactions orders by amount numerically and keeps ties stable", () => {
  const mk = (id: string, amount: string) => ({ ...stub({ id, requestedAt: "2026-11-04T09:00:00.000Z" }), amount });
  const list = [mk("a", "9.50"), mk("b", "120.00"), mk("c", "9.50")];
  assert.deepEqual(sortTransactions(list, "AMOUNT_DESC").map((t) => t.id), ["b", "a", "c"]);
  assert.deepEqual(sortTransactions(list, "AMOUNT_ASC").map((t) => t.id), ["a", "c", "b"]);
  assert.deepEqual(list.map((t) => t.id), ["a", "b", "c"]);
});

test("sortTransactions OLDEST puts earliest first", () => {
  const a = stub({ id: "a", requestedAt: "2026-11-04T11:00:00.000Z" });
  const b = stub({ id: "b", requestedAt: "2026-11-04T09:00:00.000Z" });
  assert.deepEqual(sortTransactions([a, b], "OLDEST").map((t) => t.id), ["b", "a"]);
});
