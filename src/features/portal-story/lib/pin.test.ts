import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CURTAIN_VIEWPORTS, PIN_VIEWPORTS, portalPinMetrics } from "./pin";

describe("portal pin metrics", () => {
  it("exports positive pin and curtain lengths", () => {
    assert.ok(PIN_VIEWPORTS > 0);
    assert.ok(CURTAIN_VIEWPORTS > 0);
  });

  it("computes distance from viewport height", () => {
    const m = portalPinMetrics(1000, false);
    assert.equal(m.pin, PIN_VIEWPORTS);
    assert.equal(m.curtain, CURTAIN_VIEWPORTS);
    assert.equal(m.distancePx, 1000 * (PIN_VIEWPORTS + CURTAIN_VIEWPORTS));
  });

  it("shortens pin on narrow viewports", () => {
    const m = portalPinMetrics(1000, true);
    assert.equal(m.pin, 0.95);
    assert.equal(m.curtain, 0.85);
    assert.equal(m.distancePx, 1000 * (0.95 + 0.85));
  });
});
