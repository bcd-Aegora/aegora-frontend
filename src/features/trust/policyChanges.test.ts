import assert from "node:assert/strict";
import { test } from "node:test";
import type { ApiPolicy } from "@/lib/api/types";
import { mapPolicyChanges } from "./policyChanges";

const policy = (over: Partial<ApiPolicy>): ApiPolicy => ({
  id: "pol_1",
  agentId: "agt_1",
  workspaceId: "ws_demo",
  version: 1,
  status: "ACTIVE",
  rules: {} as unknown as ApiPolicy["rules"],
  policyHash: "a".repeat(64),
  supersedesPolicyId: null,
  activeFrom: null,
  expiresAt: null,
  createdBySubject: "user_owner",
  createdAt: "2026-11-10T10:00:00.000Z",
  ...over,
});

const agents = [
  { id: "agt_1", name: "ResearchBot" },
  { id: "agt_2", name: "BuyerBot" },
];

test("rows are newest first and carry the agent name, publisher and hash", () => {
  const out = mapPolicyChanges({
    agents,
    results: [
      { agentId: "agt_1", policies: [policy({ id: "p1", version: 1, status: "SUPERSEDED" }), policy({ id: "p2", version: 2, createdAt: "2026-11-12T09:00:00.000Z" })] },
      { agentId: "agt_2", policies: [policy({ id: "p3", agentId: "agt_2", createdAt: "2026-11-11T09:00:00.000Z" })] },
    ],
  });
  assert.deepEqual(out.rows.map((r) => r.id), ["p2", "p3", "p1"]);
  assert.equal(out.rows[0].agentName, "ResearchBot");
  assert.equal(out.rows[0].publishedBy, "user_owner");
  assert.equal(out.rows[0].policyHash, "a".repeat(64));
  assert.deepEqual(out.failedAgentNames, []);
});

test("an agent whose policies failed to load is reported, not dropped silently", () => {
  const out = mapPolicyChanges({
    agents,
    results: [
      { agentId: "agt_1", policies: [policy({})] },
      { agentId: "agt_2", failed: true },
    ],
  });
  assert.equal(out.rows.length, 1);
  assert.deepEqual(out.failedAgentNames, ["BuyerBot"]);
});

test("no agents gives no rows and no failures", () => {
  assert.deepEqual(mapPolicyChanges({ agents: [], results: [] }), { rows: [], failedAgentNames: [] });
});
