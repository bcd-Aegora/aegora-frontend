import assert from "node:assert/strict";
import test from "node:test";
import { ApiClientError } from "@/lib/api/client";
import type { ApiIncident } from "@/lib/api/types";
import { clearIncidentAction, DEMO_ACTOR, openIncidentAction, type IncidentApi } from "./incidentActions";
import type { Incident } from "./types";

const NOW = () => "2026-11-13T14:02:00.000Z";

const row: ApiIncident = {
  id: "inc_1",
  workspaceId: "ws_demo",
  agentId: null,
  status: "ACTIVE",
  summary: "Provider outage",
  openedBySubject: "user_1",
  clearedBySubject: null,
  openedAt: NOW(),
  clearedAt: null,
};

function fakeApi(overrides: Partial<IncidentApi> = {}) {
  const calls: unknown[] = [];
  const api: IncidentApi = {
    openIncident: async (input) => {
      calls.push(input);
      return row;
    },
    clearIncident: async (id) => {
      calls.push(id);
      return { ...row, status: "CLEARED", clearedBySubject: "user_1", clearedAt: NOW() };
    },
    ...overrides,
  };
  return { api, calls };
}

test("an invalid reason fails as a field error and never calls the API", async () => {
  const { api, calls } = fakeApi();
  const result = await openIncidentAction({ api, scope: { kind: "workspace" }, summary: " x " });
  assert.equal(result.ok, false);
  assert.equal(!result.ok && result.field, true);
  assert.equal(calls.length, 0);
});

test("a live workspace stop sends the trimmed reason without an agentId", async () => {
  const { api, calls } = fakeApi();
  const result = await openIncidentAction({ api, scope: { kind: "workspace" }, summary: "  Provider outage " });
  assert.deepEqual(calls[0], { summary: "Provider outage" });
  assert.equal(result.ok && result.incident.openedBy, "user_1");
});

test("a live agent freeze sends the agentId", async () => {
  const { api, calls } = fakeApi();
  await openIncidentAction({ api, scope: { kind: "agent", agentId: "agt_1", agentName: "Scout" }, summary: "Odd spend" });
  assert.deepEqual(calls[0], { summary: "Odd spend", agentId: "agt_1" });
});

test("demo mode creates a local incident attributed to the demo actor", async () => {
  const result = await openIncidentAction({ api: null, scope: { kind: "workspace" }, summary: "Drill", now: NOW });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.incident.openedBy, DEMO_ACTOR);
    assert.equal(result.incident.agentId, null);
    assert.equal(result.incident.status, "ACTIVE");
    assert.match(result.incident.id, /^demo_inc_/);
  }
});

test("an API failure says nothing was changed and is not a field error", async () => {
  const { api } = fakeApi({
    openIncident: async () => {
      throw new ApiClientError(403, { code: "FORBIDDEN", message: "no", correlationId: "c1" });
    },
  });
  const result = await openIncidentAction({ api, scope: { kind: "workspace" }, summary: "Provider outage" });
  assert.equal(result.ok, false);
  if (!result.ok) {
    assert.equal(result.field, false);
    assert.match(result.failure.text, /Nothing was changed/);
  }
});

test("clearing live maps the cleared incident; clearing in demo marks it cleared locally", async () => {
  const active: Incident = {
    id: "inc_1",
    agentId: null,
    status: "ACTIVE",
    summary: "Provider outage",
    openedBy: "user_1",
    openedAt: NOW(),
    clearedBy: null,
    clearedAt: null,
  };
  const { api, calls } = fakeApi();
  const live = await clearIncidentAction({ api, incident: active });
  assert.equal(calls[0], "inc_1");
  assert.equal(live.ok && live.incident.status, "CLEARED");

  const demo = await clearIncidentAction({ api: null, incident: active, now: NOW });
  assert.equal(demo.ok && demo.incident.clearedBy, DEMO_ACTOR);
  assert.equal(demo.ok && demo.incident.clearedAt, NOW());
});
