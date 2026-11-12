import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { lifecycleMessage } from "./lifecycleMessages";

describe("lifecycleMessage", () => {
  it("says what the live API did, with the consequence", () => {
    assert.equal(lifecycleMessage("Ada", "PAUSED", true), "Ada paused. Preflight will fail closed.");
    assert.equal(lifecycleMessage("Ada", "REVOKED", true), "Ada revoked. This cannot be undone.");
    assert.equal(lifecycleMessage("Ada", "ACTIVE", true), "Ada resumed.");
  });

  it("labels local demo changes so nobody thinks the backend was touched", () => {
    assert.equal(lifecycleMessage("Ada", "PAUSED", false), "Ada paused (local demo).");
    assert.equal(lifecycleMessage("Ada", "REVOKED", false), "Ada revoked (local demo).");
    assert.equal(lifecycleMessage("Ada", "ACTIVE", false), "Ada resumed (local demo).");
  });
});
