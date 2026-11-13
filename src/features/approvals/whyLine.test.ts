import assert from "node:assert/strict";
import test from "node:test";
import { whyLine } from "./whyLine";

test("names the leading reason and the policy version", () => {
  assert.equal(
    whyLine({ reasonCodes: ["APPROVAL_REQUIRED"], policyVersion: 3 }),
    "Above the approval threshold · policy v3",
  );
});

test("counts the other reasons", () => {
  assert.equal(
    whyLine({ reasonCodes: ["PROVIDER_NOT_VERIFIED", "APPROVAL_REQUIRED"], policyVersion: 3 }),
    "Provider not verified +1 more · policy v3",
  );
  assert.equal(
    whyLine({
      reasonCodes: ["PER_TX_LIMIT_EXCEEDED", "APPROVAL_REQUIRED", "PROVIDER_NOT_VERIFIED"],
      policyVersion: 1,
    }),
    "Above the per-payment limit +2 more · policy v1",
  );
});

test("ALLOW_WITHIN_POLICY is never the reason", () => {
  assert.equal(
    whyLine({ reasonCodes: ["ALLOW_WITHIN_POLICY", "APPROVAL_REQUIRED"], policyVersion: 2 }),
    "Above the approval threshold · policy v2",
  );
});

test("with no usable reason it says so instead of inventing one", () => {
  assert.equal(whyLine({ reasonCodes: [], policyVersion: 3 }), "Held for review · policy v3");
  assert.equal(
    whyLine({ reasonCodes: ["ALLOW_WITHIN_POLICY"], policyVersion: 3 }),
    "Held for review · policy v3",
  );
});
