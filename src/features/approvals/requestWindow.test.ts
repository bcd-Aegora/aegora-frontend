import assert from "node:assert/strict";
import test from "node:test";
import { requestWindow } from "./requestWindow";

const at = (requestedAt: string, expiresAt: string) => ({ requestedAt, expiresAt });

test("formats whole hours", () => {
  assert.equal(requestWindow(at("2026-11-04T09:41:00.000Z", "2026-11-04T21:41:00.000Z")), "12h");
});

test("formats minutes under an hour", () => {
  assert.equal(requestWindow(at("2026-11-04T09:00:00.000Z", "2026-11-04T09:45:00.000Z")), "45m");
});

test("formats hours with remaining minutes", () => {
  assert.equal(requestWindow(at("2026-11-04T09:00:00.000Z", "2026-11-04T10:30:00.000Z")), "1h 30m");
});

test("switches to days past 48 hours", () => {
  assert.equal(requestWindow(at("2026-11-01T00:00:00.000Z", "2026-11-04T00:00:00.000Z")), "3d");
});

test("never shows a negative or invalid window", () => {
  assert.equal(requestWindow(at("2026-11-04T10:00:00.000Z", "2026-11-04T09:00:00.000Z")), "0m");
  assert.equal(requestWindow(at("nope", "nope")), "0m");
});
