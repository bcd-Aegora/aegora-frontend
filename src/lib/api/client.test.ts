import assert from "node:assert/strict";
import test from "node:test";
import { ApiClient, ApiClientError } from "./client";

const realFetch = globalThis.fetch;
test.afterEach(() => {
  globalThis.fetch = realFetch;
});

test("a request that never answers is aborted instead of hanging", async () => {
  globalThis.fetch = ((_url: unknown, init?: RequestInit) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(init.signal?.reason));
    })) as typeof fetch;
  const client = new ApiClient({ baseUrl: "http://api.test", timeoutMs: 20 });
  await assert.rejects(client.listAgents(), (error: Error) => error.name === "TimeoutError");
});

test("an API error body becomes an ApiClientError with status and correlation id", async () => {
  globalThis.fetch = (async () =>
    new Response(JSON.stringify({ error: { code: "FORBIDDEN", message: "no", correlationId: "c1" } }), {
      status: 403,
    })) as typeof fetch;
  const client = new ApiClient({ baseUrl: "http://api.test" });
  await assert.rejects(client.listAgents(), (error: unknown) => {
    assert.ok(error instanceof ApiClientError);
    assert.equal(error.status, 403);
    assert.equal(error.correlationId, "c1");
    return true;
  });
});

test("an unconfigured client refuses to call out", async () => {
  const client = new ApiClient({ baseUrl: "" });
  assert.equal(client.isConfigured(), false);
  await assert.rejects(client.listAgents(), /NEXT_PUBLIC_API_BASE_URL/);
});

test("createApiKey sends the explicit scopes to the server", async () => {
  const calls = captureFetch({
    id: "key_1",
    name: "Bot",
    agentId: null,
    scopes: ["preflight:run"],
    keyPrefix: "agk_live_abc",
    createdAt: "2026-12-11T00:00:00.000Z",
    lastUsedAt: null,
    revokedAt: null,
    secretKey: "agk_live_abc",
  });
  const client = new ApiClient({ baseUrl: "http://api.test", workspaceId: "ws_1" });

  await client.createApiKey({ name: "Bot", agentId: null, scopes: ["preflight:run"] });

  assert.equal(calls[0]?.method, "POST");
  assert.equal(calls[0]?.url, "http://api.test/v1/api-keys");
  assert.deepEqual(calls[0]?.body, { name: "Bot", agentId: null, scopes: ["preflight:run"] });
});

function captureFetch(responseBody: unknown, status = 200) {
  const calls: { url: string; method: string; body: unknown }[] = [];
  globalThis.fetch = (async (url: unknown, init?: RequestInit) => {
    calls.push({
      url: String(url),
      method: init?.method ?? "GET",
      body: init?.body ? JSON.parse(String(init.body)) : undefined,
    });
    return new Response(JSON.stringify(responseBody), { status });
  }) as typeof fetch;
  return calls;
}

const INCIDENT = {
  id: "inc_1",
  workspaceId: "ws_demo",
  agentId: null,
  status: "ACTIVE",
  summary: "Provider outage",
  openedBySubject: "user_1",
  clearedBySubject: null,
  openedAt: "2026-11-13T14:02:00.000Z",
  clearedAt: null,
};

test("listIncidents reads the workspace's active incidents", async () => {
  const calls = captureFetch([INCIDENT]);
  const rows = await new ApiClient({ baseUrl: "http://api.test" }).listIncidents();
  assert.equal(calls[0].method, "GET");
  assert.equal(calls[0].url, "http://api.test/v1/risk/incidents");
  assert.equal(rows[0].id, "inc_1");
});

test("openIncident sends the summary and omits agentId for a workspace stop", async () => {
  const calls = captureFetch(INCIDENT, 201);
  await new ApiClient({ baseUrl: "http://api.test" }).openIncident({ summary: "Provider outage" });
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].url, "http://api.test/v1/risk/incidents");
  assert.deepEqual(calls[0].body, { summary: "Provider outage" });
});

test("openIncident scopes to one agent when given an agentId", async () => {
  const calls = captureFetch({ ...INCIDENT, agentId: "agt_1" }, 201);
  await new ApiClient({ baseUrl: "http://api.test" }).openIncident({ summary: "Odd spend", agentId: "agt_1" });
  assert.deepEqual(calls[0].body, { summary: "Odd spend", agentId: "agt_1" });
});

test("clearIncident posts to the clear route with no body", async () => {
  const calls = captureFetch({ ...INCIDENT, status: "CLEARED" });
  await new ApiClient({ baseUrl: "http://api.test" }).clearIncident("inc_1");
  assert.equal(calls[0].method, "POST");
  assert.equal(calls[0].url, "http://api.test/v1/risk/incidents/inc_1/clear");
  assert.equal(calls[0].body, undefined);
});

test("updateService sends a PATCH with only the given fields", async () => {
  const calls = captureFetch({ id: "s1", name: "Research feed", category: null });
  const client = new ApiClient({ baseUrl: "http://api.test", workspaceId: "ws_demo" });
  await client.updateService("s1", { name: "Research feed", category: null });
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.method, "PATCH");
  assert.equal(calls[0]?.url, "http://api.test/v1/services/s1");
  assert.deepEqual(calls[0]?.body, { name: "Research feed", category: null });
});

test("getServiceHistory GETs the history route and returns the events array", async () => {
  const calls = captureFetch({
    events: [
      {
        id: "e1",
        action: "REGISTERED",
        actorSubject: "user_admin",
        changes: { name: "Feed", category: "data" },
        createdAt: "2026-11-25T14:02:00.000Z",
      },
    ],
  });
  const client = new ApiClient({ baseUrl: "http://api.test", workspaceId: "ws_demo" });
  const events = await client.getServiceHistory("s 1");
  assert.equal(calls[0]?.method, "GET");
  assert.equal(calls[0]?.url, "http://api.test/v1/services/s%201/history");
  assert.equal(events.length, 1);
  assert.equal(events[0]?.action, "REGISTERED");
});

test("getAgent GETs one agent by its encoded id", async () => {
  const calls = captureFetch({ id: "agt 1", name: "Research bot" });
  const agent = await new ApiClient({ baseUrl: "http://api.test" }).getAgent("agt 1");
  assert.equal(agent.name, "Research bot");
  assert.deepEqual(calls, [
    { url: "http://api.test/v1/agents/agt%201", method: "GET", body: undefined },
  ]);
});

/** NODE_ENV is typed read-only by @types/node; tests swap it through a plain record. */
function withNodeEnv(value: string, run: () => Promise<void>): Promise<void> {
  const env = process.env as Record<string, string | undefined>;
  const previous = env.NODE_ENV;
  env.NODE_ENV = value;
  return run().finally(() => {
    env.NODE_ENV = previous;
  });
}

test("bootstrapDemo still posts to the dev route outside production", () =>
  withNodeEnv("development", async () => {
    const calls = captureFetch({ workspaceId: "ws_demo", userSubject: "dev_owner" });
    await new ApiClient({ baseUrl: "http://api.test" }).bootstrapDemo();
    assert.deepEqual(calls, [
      { url: "http://api.test/v1/dev/bootstrap", method: "POST", body: undefined },
    ]);
  }));

test("bootstrapDemo sends nothing in production, where the API refuses it", () =>
  withNodeEnv("production", async () => {
    const calls = captureFetch({ message: "should not be called" }, 403);
    assert.equal(await new ApiClient({ baseUrl: "http://api.test" }).bootstrapDemo(), null);
    assert.deepEqual(calls, []);
  }));

test("getDecisionCounts asks the backend for one UTC day", async () => {
  const body = { day: "2026-11-30", allow: 1, review: 0, block: 2, total: 3 };
  const calls = captureFetch(body);
  const client = new ApiClient({ baseUrl: "http://api.test" });

  assert.deepEqual(await client.getDecisionCounts("2026-11-30"), body);
  assert.deepEqual(calls, [
    { url: "http://api.test/v1/preflight/decision-counts?day=2026-11-30", method: "GET", body: undefined },
  ]);
});

test("getWorkspaceQuota reads the caller's owned count and limit", async () => {
  const calls = captureFetch({ owned: 2, limit: 10 });
  const quota = await new ApiClient({ baseUrl: "http://api.test" }).getWorkspaceQuota();
  assert.deepEqual(quota, { owned: 2, limit: 10 });
  assert.deepEqual(calls, [{ url: "http://api.test/v1/workspaces/quota", method: "GET", body: undefined }]);
});

test("a refusal at the workspace limit keeps its code for the console to recognise", async () => {
  captureFetch(
    {
      error: {
        code: "WORKSPACE_LIMIT_REACHED",
        message: "You own 10 workspaces, the most allowed. Contact support to raise the limit.",
        correlationId: "cor_1",
      },
    },
    409,
  );
  await assert.rejects(
    new ApiClient({ baseUrl: "http://api.test" }).createWorkspace({ name: "Eleventh" }),
    (error: unknown) =>
      error instanceof ApiClientError && error.code === "WORKSPACE_LIMIT_REACHED" && error.status === 409,
  );
});

test("a status change carries the status the caller displayed", async () => {
  const calls = captureFetch({ id: "ag_1", status: "PAUSED" });
  await new ApiClient({ baseUrl: "http://api.test" }).pauseAgent("ag_1", "ACTIVE");

  assert.deepEqual(calls, [
    {
      url: "http://api.test/v1/agents/ag_1/pause",
      method: "POST",
      body: { expectedStatus: "ACTIVE" },
    },
  ]);
});

test("a status change without a displayed status sends no body", async () => {
  const calls = captureFetch({ id: "ag_1", status: "ACTIVE" });
  await new ApiClient({ baseUrl: "http://api.test" }).resumeAgent("ag_1");

  assert.deepEqual(calls, [
    { url: "http://api.test/v1/agents/ag_1/resume", method: "POST", body: undefined },
  ]);
});

test("getApproverSet reads the owner's REVIEW approver set", async () => {
  const calls = captureFetch({
    workspaceId: "ws_demo",
    threshold: 2,
    approvers: ["0x00000000000000000000000000000000000000A1"],
  });
  const result = await new ApiClient({ baseUrl: "http://api.test", workspaceId: "ws_demo" }).getApproverSet();

  assert.equal(result.threshold, 2);
  assert.deepEqual(calls, [{ url: "http://api.test/v1/approvers", method: "GET", body: undefined }]);
});

test("replaceApproverSet sends the whole desired set and threshold in one PUT", async () => {
  const calls = captureFetch({
    workspaceId: "ws_demo",
    threshold: 1,
    approvers: ["0x00000000000000000000000000000000000000a1"],
    chainSync: { jobId: "job_1", status: "PENDING" },
  });
  const result = await new ApiClient({ baseUrl: "http://api.test", workspaceId: "ws_demo" }).replaceApproverSet({
    approvers: ["0x00000000000000000000000000000000000000a1"],
    threshold: 1,
  });

  assert.equal(result.chainSync?.status, "PENDING");
  assert.deepEqual(calls, [
    {
      url: "http://api.test/v1/approvers",
      method: "PUT",
      body: { approvers: ["0x00000000000000000000000000000000000000a1"], threshold: 1 },
    },
  ]);
});

test("a non-owner's approver request surfaces as a 403 the panel can show as permission denied", async () => {
  captureFetch(
    { error: { code: "WORKSPACE_ROLE_DENIED", message: "Role ADMIN is not permitted to approvers:manage", correlationId: "cor_2" } },
    403,
  );
  await assert.rejects(new ApiClient({ baseUrl: "http://api.test" }).getApproverSet(), (error: unknown) => {
    assert.ok(error instanceof ApiClientError);
    assert.equal(error.status, 403);
    assert.equal(error.code, "WORKSPACE_ROLE_DENIED");
    return true;
  });
});
