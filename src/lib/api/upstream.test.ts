import assert from "node:assert/strict";
import test from "node:test";
import { errorBody, readWorkspaceId, resolveUpstreamUrl } from "./upstream";

const BASE = "http://api.test:4000/";

test("forwards v1 paths and keeps the query string", () => {
  assert.equal(
    resolveUpstreamUrl(BASE, ["v1", "approvals"], "?status=PENDING", false),
    "http://api.test:4000/v1/approvals?status=PENDING",
  );
});

test("refuses anything outside /v1 or without a configured base", () => {
  assert.equal(resolveUpstreamUrl(BASE, ["admin"], "", false), null);
  assert.equal(resolveUpstreamUrl(BASE, [], "", false), null);
  assert.equal(resolveUpstreamUrl("", ["v1", "agents"], "", false), null);
});

test("refuses dot segments and encoded or backslash separators", () => {
  assert.equal(resolveUpstreamUrl(BASE, ["v1", "..", "admin"], "", false), null);
  assert.equal(resolveUpstreamUrl(BASE, ["v1", "agents%2f..%2fadmin"], "", false), null);
  assert.equal(resolveUpstreamUrl(BASE, ["v1", "a\\b"], "", false), null);
});

test("the dev bootstrap endpoint is closed in production only", () => {
  assert.equal(resolveUpstreamUrl(BASE, ["v1", "dev", "bootstrap"], "", true), null);
  assert.ok(resolveUpstreamUrl(BASE, ["v1", "dev", "bootstrap"], "", false));
});

test("workspace ids must be short and plain", () => {
  assert.equal(readWorkspaceId("ws_demo"), "ws_demo");
  assert.equal(readWorkspaceId("ws demo"), null);
  assert.equal(readWorkspaceId("x".repeat(65)), null);
  assert.equal(readWorkspaceId(null), null);
});

test("error bodies use the API envelope", () => {
  const body = errorBody("UNAUTHENTICATED", "Sign in first.");
  assert.equal(body.error.code, "UNAUTHENTICATED");
  assert.match(body.error.correlationId, /^web_/);
});
