import assert from "node:assert/strict";
import { test } from "node:test";
import type { Transaction } from "@/features/transactions/types";
import type { Incident } from "@/features/incidents/types";
import { riskEventsFromLedger } from "./riskFromLedger";

const tx = (over: Partial<Transaction> & Pick<Transaction, "id" | "decision">): Transaction => ({
  correlationId: "cor",
  requestedAt: "2026-11-13T10:00:00.000Z",
  agentName: "ResearchBot",
  providerName: "Shadowfetch",
  providerVerified: false,
  serviceName: "Export",
  amount: "40.00",
  asset: "USDC",
  network: "Base Sepolia",
  reasonCodes: ["PER_TX_LIMIT_EXCEEDED"],
  policyVersion: 1,
  outcome: "REFUSED",
  riskNote: "",
  requestHash: "prq",
  ...over,
});

test("riskEventsFromLedger maps BLOCK rows and active incidents", () => {
  const incidents: Incident[] = [
    {
      id: "inc_1",
      agentId: "agt_1",
      status: "ACTIVE",
      summary: "Manual freeze",
      openedBy: "owner",
      openedAt: "2026-11-13T11:00:00.000Z",
      clearedBy: null,
      clearedAt: null,
    },
  ];
  const events = riskEventsFromLedger({
    transactions: [
      tx({ id: "tx_block", decision: "BLOCK" }),
      tx({
        id: "tx_allow",
        decision: "ALLOW",
        outcome: "SETTLED",
        reasonCodes: ["ALLOW_WITHIN_POLICY"],
      }),
    ],
    incidents,
    agentNames: new Map([["agt_1", "OpsCourier"]]),
  });
  assert.equal(events[0]?.id, "inc_1");
  assert.equal(events[0]?.agentName, "OpsCourier");
  assert.equal(events.some((e) => e.transactionId === "tx_block"), true);
  assert.equal(events.some((e) => e.transactionId === "tx_allow"), false);
});

test("a row with no recorded decision is a warning, not an allowed payment", () => {
  const events = riskEventsFromLedger({
    transactions: [tx({ id: "tx_null", decision: null, reasonCodes: [] })],
    incidents: [],
  });
  assert.equal(events.length, 1);
  assert.equal(events[0].severity, "warning");
  assert.match(events[0].summary, /decision not recorded/);
});
