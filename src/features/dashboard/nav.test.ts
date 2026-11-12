import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DASHBOARD_NAV } from "./nav";

describe("DASHBOARD_NAV", () => {
  it("labels the /trust route 'Audit'", () => {
    assert.equal(DASHBOARD_NAV.find((item) => item.href === "/trust")?.label, "Audit");
  });
});
