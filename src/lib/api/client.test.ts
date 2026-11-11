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
