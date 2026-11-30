import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULT_QUERY, forAgent, isNarrowed, listApprovals } from "./approvalListing";
import type { ApprovalRequest } from "./types";

const make = (id: string, over: Partial<ApprovalRequest>): ApprovalRequest => ({
  id,
  transactionId: `txn_${id}`,
  agentName: "ResearchBot",
  providerName: "Lumen Reports",
  providerVerified: true,
  serviceName: "Report",
  amount: "1.00",
  asset: "USDC",
  network: "Base Sepolia",
  recipient: "0x91Ac…4f2E",
  reasonCodes: ["APPROVAL_REQUIRED"],
  policyVersion: 1,
  riskFlags: [],
  requestedAt: "2026-11-04T09:00:00.000Z",
  expiresAt: "2026-11-04T21:00:00.000Z",
  status: "PENDING",
  ...over,
});

const rows = [
  make("a", { amount: "12.00", riskFlags: ["big"], expiresAt: "2026-11-04T22:00:00.000Z", requestedAt: "2026-11-04T09:00:00.000Z" }),
  make("b", { amount: "6.50", providerName: "Orbital Search", expiresAt: "2026-11-04T20:00:00.000Z", requestedAt: "2026-11-04T10:00:00.000Z" }),
  make("c", { amount: "6.50", agentName: "OpsBot", expiresAt: "2026-11-04T23:00:00.000Z", requestedAt: "2026-11-04T08:00:00.000Z" }),
];
const ids = (list: ApprovalRequest[]) => list.map((e) => e.id).join("");

test("default query keeps queue order", () => {
  assert.equal(ids(listApprovals(rows, DEFAULT_QUERY)), "abc");
});

test("search is case-insensitive across agent, provider and id", () => {
  assert.equal(ids(listApprovals(rows, { ...DEFAULT_QUERY, search: "orbital" })), "b");
  assert.equal(ids(listApprovals(rows, { ...DEFAULT_QUERY, search: "OPSBOT" })), "c");
  assert.equal(ids(listApprovals(rows, { ...DEFAULT_QUERY, search: "  lumen " })), "ac");
});

test("risk filter splits flagged from clear", () => {
  assert.equal(ids(listApprovals(rows, { ...DEFAULT_QUERY, risk: "FLAGGED" })), "a");
  assert.equal(ids(listApprovals(rows, { ...DEFAULT_QUERY, risk: "CLEAR" })), "bc");
});

test("sorts by amount with ties keeping queue order", () => {
  assert.equal(ids(listApprovals(rows, { ...DEFAULT_QUERY, sort: "AMOUNT_DESC" })), "abc");
  assert.equal(ids(listApprovals(rows, { ...DEFAULT_QUERY, sort: "AMOUNT_ASC" })), "bca");
});

test("sorts by expiry and recency", () => {
  assert.equal(ids(listApprovals(rows, { ...DEFAULT_QUERY, sort: "EXPIRY" })), "bac");
  assert.equal(ids(listApprovals(rows, { ...DEFAULT_QUERY, sort: "NEWEST" })), "bac");
});

test("does not mutate its input and reports narrowing", () => {
  listApprovals(rows, { ...DEFAULT_QUERY, sort: "AMOUNT_ASC" });
  assert.equal(ids([...rows]), "abc");
  assert.equal(isNarrowed(DEFAULT_QUERY), false);
  assert.equal(isNarrowed({ ...DEFAULT_QUERY, search: "x" }), true);
  assert.equal(isNarrowed({ ...DEFAULT_QUERY, sort: "EXPIRY" }), false);
});

test("forAgent keeps one agent's rows, and everything when no agent is asked for", () => {
  const mixed = [make("x", { agentId: "agt_1" }), make("y", { agentId: "agt_2" }), make("z", {})];
  assert.equal(forAgent(mixed, "agt_2").map((entry) => entry.id).join(), "y");
  assert.equal(forAgent(mixed).length, 3);
  assert.equal(forAgent(mixed, "missing").length, 0);
});
