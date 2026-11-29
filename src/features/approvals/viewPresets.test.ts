import assert from "node:assert/strict";
import test from "node:test";
import { applyApprovalPreset, APPROVAL_VIEW_PRESET_LABELS } from "./viewPresets";

test("NEEDS_ACTION resets to the default waiting queue", () => {
  assert.deepEqual(applyApprovalPreset("NEEDS_ACTION"), {
    search: "",
    risk: "ALL",
    sort: "DEFAULT",
  });
});

test("EXPIRING_SOON sorts by expiry", () => {
  assert.deepEqual(applyApprovalPreset("EXPIRING_SOON"), {
    search: "",
    risk: "ALL",
    sort: "EXPIRY",
  });
});

test("HIGH_RISK narrows to flagged rows", () => {
  assert.deepEqual(applyApprovalPreset("HIGH_RISK"), {
    search: "",
    risk: "FLAGGED",
    sort: "DEFAULT",
  });
});

test("preset labels match the Wave 1 reviewer shortcuts", () => {
  assert.equal(APPROVAL_VIEW_PRESET_LABELS.NEEDS_ACTION, "Needs action");
  assert.equal(APPROVAL_VIEW_PRESET_LABELS.EXPIRING_SOON, "Expiring soon");
  assert.equal(APPROVAL_VIEW_PRESET_LABELS.HIGH_RISK, "High risk");
});
