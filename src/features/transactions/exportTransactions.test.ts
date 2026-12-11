import assert from "node:assert/strict";
import test from "node:test";
import { transactionsToCsv, transactionsToJson } from "./exportTransactions";
import type { Transaction } from "./types";

const sample: Transaction = {
  id: "tx_1",
  correlationId: "corr_1",
  requestedAt: "2026-12-10T10:00:00.000Z",
  agentName: "Treasury, Bot",
  providerName: '=HYPERLINK("https://evil.test")',
  providerVerified: true,
  serviceName: 'Market "Pro" Feed',
  amount: "12.50",
  asset: "USDC",
  network: "base-sepolia",
  decision: "ALLOW",
  reasonCodes: ["POLICY_ALLOW"],
  policyVersion: 2,
  approvedBy: "owner@example.com",
  outcome: "SETTLED",
  riskNote: "OK",
  txHash: "0xabc",
  requestHash: "0xreq",
  receiptHash: "0xrec",
};

test("transactionsToCsv escapes quotes, commas, and spreadsheet formulas", () => {
  const csv = transactionsToCsv([sample]);
  const [header, row] = csv.split("\r\n");
  assert.match(header, /^id,requestedAt,agentName,/);
  assert.match(row, /"Treasury, Bot"/);
  assert.match(row, /"'=HYPERLINK\(""https:\/\/evil\.test""\)"/);
  assert.match(row, /"Market ""Pro"" Feed"/);
});

test("transactionsToJson includes exportedAt, count, and transactions", () => {
  const json = transactionsToJson([sample], "2026-12-11T00:00:00.000Z");
  const parsed = JSON.parse(json) as { exportedAt: string; count: number; transactions: Transaction[] };
  assert.equal(parsed.exportedAt, "2026-12-11T00:00:00.000Z");
  assert.equal(parsed.count, 1);
  assert.equal(parsed.transactions[0]?.id, "tx_1");
});
