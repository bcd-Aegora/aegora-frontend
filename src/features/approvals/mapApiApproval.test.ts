import assert from "node:assert/strict";
import test from "node:test";
import type { ApiAgent, ApiApproval, ApiPaidService, ApiProvider } from "@/lib/api/types";
import { mapApiApproval } from "./mapApiApproval";

const row = {
  id: "appr_1",
  paymentRequestId: "pr_1",
  agentId: "agent_1",
  providerId: "acme_snapshot",
  category: "data",
  amountBaseUnits: "150000",
  asset: "USDC",
  network: "eip155:84532",
  reasonCodes: [],
  policyVersion: 1,
  createdAt: "2026-11-13T09:00:00.000Z",
  expiresAt: "2026-11-14T09:00:00.000Z",
  status: "PENDING",
} as unknown as ApiApproval;

const agents = [{ id: "agent_1", name: "DemoBot" }] as unknown as ApiAgent[];
const services = [
  { id: "svc_1", externalKey: "acme_snapshot", name: "Market snapshot", providerId: "prov_1" },
] as unknown as ApiPaidService[];
const providers = [{ id: "prov_1", name: "Acme Data", verified: true }] as unknown as ApiProvider[];

test("names come from the agent, service and provider lookups", () => {
  const m = mapApiApproval(row, { agents, services, providers });
  assert.equal(m.agentName, "DemoBot");
  assert.equal(m.serviceName, "Market snapshot");
  assert.equal(m.providerName, "Acme Data");
  assert.equal(m.providerVerified, true);
});

test("without lookups the ids are shown, never blank", () => {
  const m = mapApiApproval(row);
  assert.equal(m.agentName, "agent_1");
  assert.equal(m.providerName, "acme_snapshot");
  assert.equal(m.providerVerified, false);
});

test("keeps the exact base-unit amount, so an approved request can be settled", () => {
  assert.equal(mapApiApproval(row).amountBaseUnits, "150000");
});

test("keeps the agent id, so a queue can be filtered to one agent", () => {
  assert.equal(mapApiApproval(row).agentId, "agent_1");
});
