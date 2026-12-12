import assert from "node:assert/strict";
import test from "node:test";
import { ApiClientError } from "@/lib/api/client";
import { describeApprovalError } from "./describeApprovalError";

const apiError = (status: number, code = "X") =>
  new ApiClientError(status, { code, message: "boom", correlationId: "corr_1" });

test("403 on decide is permission denied, not retryable, and says nothing was paid", () => {
  const result = describeApprovalError(apiError(403), "decide");
  assert.equal(result.kind, "permission");
  assert.equal(result.tone, "danger");
  assert.equal(result.retryable, false);
  assert.match(result.text, /permission/i);
  assert.match(result.text, /nothing was paid/i);
});

test("409 is a stale decision, shown as a warning", () => {
  const result = describeApprovalError(apiError(409), "decide");
  assert.equal(result.kind, "warning");
  assert.equal(result.tone, "warning");
  assert.equal(result.retryable, false);
});

test("expired sessions are warnings rather than permission failures", () => {
  const result = describeApprovalError(apiError(401), "load");
  assert.equal(result.kind, "warning");
  assert.equal(result.retryable, false);
});

test("server and network failures are retryable and never described as an empty queue", () => {
  const server = describeApprovalError(apiError(500), "load");
  assert.equal(server.kind, "dependency");
  assert.equal(server.retryable, true);
  const network = describeApprovalError(new TypeError("fetch failed"), "load");
  assert.equal(network.kind, "dependency");
  assert.equal(network.retryable, true);
  assert.match(network.text, /not an empty queue/i);
});

test("the correlation id is included for support", () => {
  assert.ok(describeApprovalError(apiError(500), "decide").text.includes("corr_1"));
});

test("APPROVAL_WALLET_NOT_LINKED says to link a wallet, whatever the message wording", () => {
  const result = describeApprovalError(apiError(400, "APPROVAL_WALLET_NOT_LINKED"), "decide");
  assert.match(result.text, /no approval wallet linked/i);
  assert.match(result.text, /Settings/);
  assert.doesNotMatch(result.text, /did not match/i);
  assert.equal(result.retryable, false);
});

test("a real signature mismatch still says it did not match", () => {
  const result = describeApprovalError(apiError(400, "APPROVAL_SIGNATURE_INVALID"), "decide");
  assert.match(result.text, /did not match/i);
});

test("APPROVAL_SIGNATURE_INVALID is a mismatch even if its message mentions linking a wallet", () => {
  const error = new ApiClientError(400, {
    code: "APPROVAL_SIGNATURE_INVALID",
    message: "Link your approval wallet in Settings before approving REVIEW payments.",
    correlationId: "corr_1",
  });
  assert.match(describeApprovalError(error, "decide").text, /did not match/i);
});
