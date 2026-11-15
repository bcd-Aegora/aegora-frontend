import assert from "node:assert/strict";
import test from "node:test";
import { ApiClientError } from "@/lib/api/client";
import { shouldRotateKey } from "./shouldRotateKey";

const apiError = (status: number) =>
  new ApiClientError(status, { code: "X", message: "m", correlationId: "c" } as never);

test("rotates after a successful response", () => {
  assert.equal(shouldRotateKey(null), true);
});

test("rotates after a definite rejection", () => {
  for (const status of [400, 403, 409, 422]) assert.equal(shouldRotateKey(apiError(status)), true, String(status));
});

test("keeps the key after 5xx and 502", () => {
  for (const status of [500, 502, 503, 504]) assert.equal(shouldRotateKey(apiError(status)), false, String(status));
});

test("keeps the key after a timeout, TypeError or unknown error", () => {
  const timeout = new Error("t");
  timeout.name = "TimeoutError";
  assert.equal(shouldRotateKey(timeout), false);
  assert.equal(shouldRotateKey(new TypeError("fetch failed")), false);
  assert.equal(shouldRotateKey("boom"), false);
});
