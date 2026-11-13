import assert from "node:assert/strict";
import test from "node:test";
import { formatCaptured, splitReason } from "./reasonText";

test("splitReason separates a leading CODE: from the sentence", () => {
  assert.deepEqual(splitReason("APPROVAL_REQUIRED: amount exceeds the human-review threshold."), {
    code: "APPROVAL_REQUIRED",
    text: "Amount exceeds the human-review threshold.",
  });
});

test("splitReason leaves plain sentences and lowercase prefixes alone", () => {
  assert.deepEqual(splitReason("Over the daily limit."), { code: null, text: "Over the daily limit." });
  assert.deepEqual(splitReason("note: keep this"), { code: null, text: "note: keep this" });
});

test("splitReason keeps a bare code readable", () => {
  assert.deepEqual(splitReason("DUPLICATE_REQUEST"), { code: "DUPLICATE_REQUEST", text: "DUPLICATE_REQUEST" });
});

test("formatCaptured shows a fixed UTC time people can read", () => {
  assert.equal(formatCaptured("2026-11-12T13:51:35.075Z"), "12 Nov 2026, 13:51 UTC");
});

test("formatCaptured returns unparseable input unchanged instead of 'Invalid Date'", () => {
  assert.equal(formatCaptured("not a date"), "not a date");
});
