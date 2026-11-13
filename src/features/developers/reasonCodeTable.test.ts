import assert from "node:assert/strict";
import test from "node:test";
import { REASON_COPY } from "@/lib/domain/decision";
import { buildReasonRows, filterReasonRows, REASON_FIX } from "./reasonCodeTable";

const rows = buildReasonRows();

test("every reason code has a meaning and a non-empty fix", () => {
  for (const code of Object.keys(REASON_COPY)) {
    const row = rows.find((r) => r.code === code);
    assert.ok(row, `missing row for ${code}`);
    assert.ok(row.meaning.length > 0, `empty meaning for ${code}`);
    assert.ok(row.fix.trim().length > 0, `empty fix for ${code}`);
  }
  assert.equal(rows.length, Object.keys(REASON_FIX).length);
});

test("an empty or blank query returns every row", () => {
  assert.equal(filterReasonRows(rows, "").length, rows.length);
  assert.equal(filterReasonRows(rows, "   ").length, rows.length);
});

test("search matches the code, case-insensitively, with spaces standing in for underscores", () => {
  const byCode = filterReasonRows(rows, "approval required");
  assert.ok(byCode.some((r) => r.code === "APPROVAL_REQUIRED"));
  assert.ok(filterReasonRows(rows, "approval_required").some((r) => r.code === "APPROVAL_REQUIRED"));
  assert.ok(filterReasonRows(rows, "APPROVAL").length >= 1);
});

test("search matches the meaning and the fix text", () => {
  assert.ok(filterReasonRows(rows, "daily budget").some((r) => r.code === "DAILY_BUDGET_EXCEEDED"));
  assert.ok(filterReasonRows(rows, "idempotency key").some((r) => r.code === "DUPLICATE_REQUEST"));
});

test("no match returns an empty list", () => {
  assert.deepEqual(filterReasonRows(rows, "zzzz-not-a-code"), []);
});
