import assert from "node:assert/strict";
import { test } from "node:test";
import type { ApiServiceHistoryEvent } from "@/lib/api/types";
import { describeHistoryEvent, formatHistoryTime } from "./serviceHistory";

const base = { id: "e1", actorSubject: "user_admin", createdAt: "2026-11-25T14:02:00.000Z" };
const event = (action: string, changes: unknown): ApiServiceHistoryEvent =>
  ({ ...base, action, changes }) as ApiServiceHistoryEvent;

test("REGISTERED shows the initial name and category", () => {
  assert.deepEqual(describeHistoryEvent(event("REGISTERED", { name: "Feed", category: "data" })), {
    title: "Registered",
    details: ['Name "Feed"', 'Category "data"'],
  });
});

test("REGISTERED without a category omits the category line", () => {
  assert.deepEqual(describeHistoryEvent(event("REGISTERED", { name: "Feed", category: null })), {
    title: "Registered",
    details: ['Name "Feed"'],
  });
});

test("UPDATED renders a rename", () => {
  assert.deepEqual(
    describeHistoryEvent(event("UPDATED", { name: { from: "Feed", to: "Research feed" } })),
    { title: "Edited", details: ['Renamed "Feed" to "Research feed"'] },
  );
});

test("UPDATED renders a category change, a clear and a first set", () => {
  assert.deepEqual(
    describeHistoryEvent(event("UPDATED", { category: { from: "data", to: "research" } })).details,
    ['Category changed from "data" to "research"'],
  );
  assert.deepEqual(
    describeHistoryEvent(event("UPDATED", { category: { from: "data", to: null } })).details,
    ['Category cleared (was "data")'],
  );
  assert.deepEqual(
    describeHistoryEvent(event("UPDATED", { category: { from: null, to: "data" } })).details,
    ['Category set to "data"'],
  );
});

test("UPDATED renders both fields in order name then category", () => {
  const out = describeHistoryEvent(
    event("UPDATED", { name: { from: "A", to: "B" }, category: { from: null, to: "x" } }),
  );
  assert.deepEqual(out.details, ['Renamed "A" to "B"', 'Category set to "x"']);
});

test("PAUSED and RESUMED have no detail lines", () => {
  assert.deepEqual(describeHistoryEvent(event("PAUSED", null)), { title: "Paused", details: [] });
  assert.deepEqual(describeHistoryEvent(event("RESUMED", null)), { title: "Resumed", details: [] });
});

test("an unknown action or malformed changes degrade to a generic title with no details", () => {
  assert.deepEqual(describeHistoryEvent(event("SOMETHING_NEW", null)), { title: "Changed", details: [] });
  assert.deepEqual(describeHistoryEvent(event("UPDATED", "oops")), { title: "Edited", details: [] });
});

test("formatHistoryTime formats a UTC timestamp and survives garbage", () => {
  const out = formatHistoryTime("2026-11-25T14:02:00.000Z", "UTC");
  assert.match(out, /25 Nov 2026/);
  assert.match(out, /14:02/);
  assert.equal(formatHistoryTime("not a date"), "Unknown time");
});

test("formatHistoryTime renders just after midnight as 00:xx, never 24:xx", () => {
  const out = formatHistoryTime("2026-11-25T00:05:00.000Z", "UTC");
  assert.match(out, /00:05/);
  assert.doesNotMatch(out, /24:/);
});
