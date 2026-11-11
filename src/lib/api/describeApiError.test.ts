import assert from "node:assert/strict";
import test from "node:test";
import { ApiClientError } from "./client";
import { describeApiError } from "./describeApiError";

const apiError = (status: number) =>
  new ApiClientError(status, { code: "E", message: "bad", correlationId: "corr_7" });

test("a failed load says the list is unknown, never empty", () => {
  const failure = describeApiError(new TypeError("fetch failed"), { mode: "loading", subject: "agents" });
  assert.equal(failure.retryable, true);
  assert.match(failure.text, /unknown, not empty/);
});

test("403 while saving is not retryable and says nothing was changed", () => {
  const failure = describeApiError(apiError(403), { mode: "saving", subject: "policies" });
  assert.equal(failure.retryable, false);
  assert.match(failure.text, /not allowed to change policies/);
  assert.match(failure.text, /Nothing was changed/);
});

test("validation errors surface the API message and are not retryable", () => {
  const failure = describeApiError(apiError(422), { mode: "saving", subject: "agents" });
  assert.equal(failure.retryable, false);
  assert.match(failure.text, /rejected these values: bad/);
});

test("server errors are retryable and carry the correlation id", () => {
  const failure = describeApiError(apiError(500), { mode: "saving", subject: "agents" });
  assert.equal(failure.retryable, true);
  assert.ok(failure.text.includes("corr_7"));
});
