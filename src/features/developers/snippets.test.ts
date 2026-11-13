import assert from "node:assert/strict";
import test from "node:test";
import { curlSnippet, fetchSnippet, sampleBody } from "./snippets";

const body = sampleBody("agt_123");

test("sampleBody uses the agent id and a placeholder key, never a real-looking secret", () => {
  assert.equal(body.agentId, "agt_123");
  assert.equal(body.idempotencyKey, "pf_REPLACE_WITH_A_UNIQUE_ID");
  assert.match(body.amountBaseUnits, /^[1-9]\d*$/);
});

test("curl snippet targets /v1/preflight with the workspace header and the JSON body", () => {
  const text = curlSnippet(body, "ws_demo");
  assert.match(text, /curl -X POST "\$AEGORA_API_URL\/v1\/preflight"/);
  assert.match(text, /-H "x-workspace-id: ws_demo"/);
  assert.match(text, /-H "content-type: application\/json"/);
  assert.ok(text.includes('-H "authorization: Bearer $AEGORA_API_TOKEN" ' + "\\" + "\n"));
  assert.ok(text.includes(JSON.stringify(body, null, 2)));
  assert.ok(text.includes("agt_123"));
  assert.ok(text.includes(" \\\n  -H"));
});

test("curl snippet escapes single quotes so the shell command cannot be broken out of", () => {
  const nasty = { ...body, category: "it's'; rm -rf / #" };
  const text = curlSnippet(nasty, "ws_demo");
  assert.ok(text.includes("it'\\''s'\\''; rm -rf / #"));
  assert.ok(!text.includes("it's'; rm"));
});

test("fetch snippet posts the same body to /v1/preflight", () => {
  const text = fetchSnippet(body, "ws_demo");
  assert.match(text, /fetch\(`\$\{process\.env\.AEGORA_API_URL\}\/v1\/preflight`/);
  assert.match(text, /"x-workspace-id": "ws_demo"/);
  assert.ok(text.includes("authorization: `Bearer ${process.env.AEGORA_API_TOKEN}`"));
  assert.ok(text.includes(JSON.stringify(body, null, 2)));
});
