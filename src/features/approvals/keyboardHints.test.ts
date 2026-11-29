import test from "node:test";
import assert from "node:assert/strict";
import { formatApprovalKeyboardHints } from "./keyboardHints";

test("includes approve/reject hints when user can decide", () => {
  const hints = formatApprovalKeyboardHints(true);
  assert.ok(hints.includes("A: Approve"));
  assert.ok(hints.includes("R: Reject"));
});

test("keeps navigation hints but omits decision hints when user cannot decide", () => {
  assert.deepEqual(formatApprovalKeyboardHints(false), ["J/K: Move", "Esc: Cancel"]);
});
