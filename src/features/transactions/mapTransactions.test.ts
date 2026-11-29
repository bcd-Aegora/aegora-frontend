import assert from "node:assert/strict";
import { test } from "node:test";
import type { ApiAgent, ApiPaidService, ApiTransaction } from "@/lib/api/types";
import { mapApiTransactions } from "./mapTransactions";

test("mapApiTransactions joins agent/service names and maps SETTLED", () => {
  const agents = [
    { id: "agt_1", name: "ResearchBot" },
  ] as ApiAgent[];
  const services = [
    {
      id: "svc_1",
      externalKey: "prov_demo",
      name: "Market snapshot",
    },
  ] as ApiPaidService[];
  const rows = [
    {
      id: "tx_1",
      agentId: "agt_1",
      providerId: "prov_demo",
      amountBaseUnits: "1250000",
      asset: "USDC",
      network: "eip155:84532",
      status: "SETTLED",
      settlementReference: "stub:abc",
      failureDetail: null,
      correlationId: "cor_1",
      paymentRequestId: "prq_1",
      createdAt: "2026-11-11T12:00:00.000Z",
      decision: "REVIEW",
      reasonCodes: ["APPROVAL_REQUIRED"],
      policyVersion: 2,
      policyHash: "hash_2",
      approvalId: "apr_1",
    },
  ] as ApiTransaction[];

  const [tx] = mapApiTransactions({ rows, agents, services });
  assert.equal(tx?.agentName, "ResearchBot");
  assert.equal(tx?.serviceName, "Market snapshot");
  assert.equal(tx?.amount, "1.25");
  assert.equal(tx?.network, "Base Sepolia");
  assert.equal(tx?.outcome, "SETTLED");
  assert.equal(tx?.decision, "REVIEW");
  assert.deepEqual(tx?.reasonCodes, ["APPROVAL_REQUIRED"]);
  assert.equal(tx?.policyVersion, 2);
  assert.equal(tx?.approvalId, "apr_1");
  assert.equal(tx?.agentId, "agt_1");
  assert.equal(tx?.paymentRequestId, "prq_1");
  assert.match(tx?.riskNote ?? "", /stub:abc/);
  assert.equal(tx?.receiptHash, undefined);
});

test("mapApiTransactions attaches receipt hash and inprocess anchor", () => {
  const rows = [
    {
      id: "tx_2",
      agentId: "agt_1",
      providerId: "prov_demo",
      amountBaseUnits: "1000000",
      asset: "USDC",
      network: "eip155:84532",
      status: "SETTLED",
      settlementReference: "stub:xyz",
      failureDetail: null,
      correlationId: null,
      paymentRequestId: "prq_2",
      createdAt: "2026-11-12T12:00:00.000Z",
      decision: "ALLOW",
      reasonCodes: [],
      policyVersion: 1,
      policyHash: "hash",
      approvalId: null,
    },
  ] as unknown as ApiTransaction[];
  const hash = "ab".repeat(32);
  const [tx] = mapApiTransactions({
    rows,
    agents: [{ id: "agt_1", name: "Bot" }] as ApiAgent[],
    services: [],
    receipts: [
      {
        id: "rcpt_1",
        paymentRequestId: "prq_2",
        receiptHash: hash,
        anchorStatus: "ANCHORED",
        anchorReference: `inprocess:${hash}`,
      },
    ] as unknown as import("@/lib/api/types").ApiReceipt[],
  });
  assert.equal(tx?.receiptHash, hash);
  assert.equal(tx?.anchorTx, `inprocess:${hash}`);
});

test("mapApiTransactions keeps a missing decision as null instead of defaulting to ALLOW", () => {
  const rows = [
    {
      id: "tx_n",
      agentId: "agt_1",
      providerId: "prov_demo",
      amountBaseUnits: "1000000",
      asset: "USDC",
      network: "eip155:84532",
      status: "SETTLED",
      settlementReference: "stub:n",
      failureDetail: null,
      correlationId: "cor_n",
      paymentRequestId: "prq_n",
      createdAt: "2026-11-11T12:00:00.000Z",
      decision: null,
      reasonCodes: [],
    },
  ] as unknown as ApiTransaction[];
  const [mapped] = mapApiTransactions({ rows, agents: [], services: [] });
  assert.equal(mapped.decision, null);
});

test("mapApiTransactions preserves UNCERTAIN as an unknown settlement outcome", () => {
  const rows = [{
    id: "tx_uncertain",
    agentId: "agt_1",
    providerId: "prov_demo",
    amountBaseUnits: "1000000",
    asset: "USDC",
    network: "eip155:84532",
    status: "UNCERTAIN",
    paymentRequestId: "prq_uncertain",
    createdAt: "2026-11-12T12:00:00.000Z",
  }] as unknown as ApiTransaction[];

  const [mapped] = mapApiTransactions({ rows, agents: [], services: [] });
  assert.equal(mapped.outcome, "UNKNOWN_SETTLEMENT");
});
