import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ApiClientError } from "@/lib/api/client";
import { classifyWorkspaceLookupFailure } from "./workspace-lookup-failure";

const body = { code: "x", message: "x", correlationId: "c" };

describe("classifyWorkspaceLookupFailure", () => {
  it("treats a rejected token as signed out", () => {
    assert.equal(classifyWorkspaceLookupFailure(new ApiClientError(401, body)), "signed_out");
  });

  it("never reports a failed lookup as having no workspace", () => {
    for (const status of [403, 429, 500, 503]) {
      assert.equal(classifyWorkspaceLookupFailure(new ApiClientError(status, body)), "unavailable");
    }
    assert.equal(classifyWorkspaceLookupFailure(new Error("fetch failed")), "unavailable");
    assert.equal(classifyWorkspaceLookupFailure("boom"), "unavailable");
  });
});
