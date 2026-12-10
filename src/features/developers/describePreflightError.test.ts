import assert from "node:assert/strict";
import test from "node:test";
import { ApiClientError } from "@/lib/api/client";
import { describePreflightError } from "./describePreflightError";

const apiError = (status: number) =>
  new ApiClientError(status, { code: "E", message: "bad", correlationId: "corr_9" });

test("403 reads as a permission problem and states that no money moved", () => {
  const text = describePreflightError(apiError(403));
  assert.match(text, /not allowed/i);
  assert.match(text, /no money moved/i);
});

test("validation errors surface the API message", () => {
  assert.match(describePreflightError(apiError(422)), /rejected these values: bad/);
});

test("a network TypeError is described as unreachable, not as a raw fetch error", () => {
  const text = describePreflightError(new TypeError("Failed to fetch"));
  assert.match(text, /could not reach/i);
  assert.doesNotMatch(text, /Failed to fetch/);
});

test("local validation errors pass through unchanged", () => {
  assert.equal(describePreflightError(new Error("Give your agent a name.")), "Give your agent a name.");
});
