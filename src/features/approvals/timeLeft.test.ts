import assert from "node:assert/strict";
import test from "node:test";
import { timeLeft } from "./timeLeft";

const EXPIRES = "2026-11-04T12:00:00.000Z";
const at = (iso: string) => Date.parse(iso);

test("hours and minutes while there is plenty of time", () => {
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-04T09:50:00.000Z")), { label: "2h 10m left", tone: "ok" });
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-04T10:00:00.000Z")), { label: "2h left", tone: "ok" });
});

test("exactly one hour left is still ok, under an hour is soon", () => {
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-04T11:00:00.000Z")), { label: "1h left", tone: "ok" });
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-04T11:15:00.000Z")), { label: "45m left", tone: "soon" });
});

test("rounds a partial minute up so it never reads 0m left", () => {
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-04T11:59:30.000Z")), { label: "1m left", tone: "soon" });
});

test("at or past expiry it says Expired", () => {
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-04T12:00:00.000Z")), { label: "Expired", tone: "expired" });
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-05T12:00:00.000Z")), { label: "Expired", tone: "expired" });
});

test("switches to days from 48 hours", () => {
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-01T12:00:00.000Z")), { label: "3d left", tone: "ok" });
});

test("an invalid date gives no countdown instead of a false Expired", () => {
  assert.equal(timeLeft("nope", at("2026-11-04T12:00:00.000Z")), null);
});

test("never overstates days: 60h left is 2d, not 3d", () => {
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-02T00:00:00.000Z")), { label: "2d left", tone: "ok" });
});

test("just under 48h stays in hours and minutes", () => {
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-02T12:01:00.000Z")), { label: "47h 59m left", tone: "ok" });
});

test("exactly 48h left is 2d", () => {
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-02T12:00:00.000Z")), { label: "2d left", tone: "ok" });
});

test("59m59s left reads as 1h, still ok", () => {
  assert.deepEqual(timeLeft(EXPIRES, at("2026-11-04T11:00:01.000Z")), { label: "1h left", tone: "ok" });
});

test("a non-finite now gives no countdown instead of NaN text", () => {
  assert.equal(timeLeft(EXPIRES, Number.NaN), null);
});
