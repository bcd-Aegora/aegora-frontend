import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isClaimDemoWorkspaceEnabled } from "./claim-demo-flag";

describe("isClaimDemoWorkspaceEnabled", () => {
  it("is false by default in development", () => {
    assert.equal(
      isClaimDemoWorkspaceEnabled({ NODE_ENV: "development" } as NodeJS.ProcessEnv),
      false,
    );
  });

  it("is true only when non-production and flag is exactly 1", () => {
    assert.equal(
      isClaimDemoWorkspaceEnabled({
        NODE_ENV: "development",
        AEGORA_CLAIM_DEMO_WORKSPACE: "1",
      } as NodeJS.ProcessEnv),
      true,
    );
    assert.equal(
      isClaimDemoWorkspaceEnabled({
        NODE_ENV: "development",
        AEGORA_CLAIM_DEMO_WORKSPACE: "true",
      } as NodeJS.ProcessEnv),
      false,
    );
  });

  it("is always false in production even if flag is set", () => {
    assert.equal(
      isClaimDemoWorkspaceEnabled({
        NODE_ENV: "production",
        AEGORA_CLAIM_DEMO_WORKSPACE: "1",
      } as NodeJS.ProcessEnv),
      false,
    );
  });
});
