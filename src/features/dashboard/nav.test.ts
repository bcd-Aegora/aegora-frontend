import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { DASHBOARD_HREFS, DASHBOARD_NAV, visibleNav } from "./nav";

const hrefs = (role: Parameters<typeof visibleNav>[0]) => visibleNav(role).map((item) => item.href);

describe("DASHBOARD_NAV", () => {
  it("labels the /policies route 'Budgets'", () => {
    assert.equal(DASHBOARD_NAV.find((item) => item.href === "/policies")?.label, "Budgets");
  });

  it("lists System status for owners and admins only", () => {
    assert.equal(DASHBOARD_NAV.find((item) => item.href === "/status")?.label, "System status");
    assert.ok(hrefs("owner").includes("/status"));
    assert.ok(hrefs("admin").includes("/status"));
    assert.ok(!hrefs("developer").includes("/status"));
    assert.ok(!hrefs("reviewer").includes("/status"));
  });

  it("labels the /trust route 'Audit'", () => {
    assert.equal(DASHBOARD_NAV.find((item) => item.href === "/trust")?.label, "Audit");
  });

  it("no longer lists the simulator or provider studio", () => {
    assert.ok(!DASHBOARD_NAV.some((item) => item.href === "/provider"));
  });
});

describe("visibleNav", () => {
  it("shows owner and admin every item", () => {
    assert.deepEqual(hrefs("owner"), DASHBOARD_NAV.map((item) => item.href));
    assert.deepEqual(hrefs("admin"), DASHBOARD_NAV.map((item) => item.href));
  });

  it("shows developers the build tools but not Approvals or Audit", () => {
    assert.deepEqual(hrefs("developer"), [
      "/overview",
      "/agents",
      "/policies",
      "/services",
      "/transactions",
      "/developers",
      "/settings",
    ]);
  });

  it("hides Developers from reviewers", () => {
    assert.ok(!hrefs("reviewer").includes("/developers"));
  });

  it("shows reviewers the read-only set including Approvals and Audit", () => {
    assert.deepEqual(hrefs("reviewer"), [
      "/overview",
      "/agents",
      "/policies",
      "/approvals",
      "/services",
      "/transactions",
      "/trust",
      "/settings",
    ]);
  });
});

describe("route protection", () => {
  it("protects the developers page", () => {
    assert.ok(DASHBOARD_HREFS.includes("/developers"));
  });

  it("still protects routes that left the nav", () => {
    assert.ok(DASHBOARD_HREFS.includes("/provider"));
  });

  it("protects setup step 2 without listing it in the nav", () => {
    assert.ok(DASHBOARD_HREFS.includes("/welcome"));
    assert.ok(!DASHBOARD_NAV.some((item) => item.href === "/welcome"));
  });

  it("protects the create-another-workspace page without listing it in the nav", () => {
    assert.ok(DASHBOARD_HREFS.includes("/workspaces"));
    assert.ok(!DASHBOARD_NAV.some((item) => item.href.startsWith("/workspaces")));
  });

  it("protects the verify-email page without listing it in the nav", () => {
    assert.ok(DASHBOARD_HREFS.includes("/verify-email"));
    assert.ok(!DASHBOARD_NAV.some((item) => item.href === "/verify-email"));
  });

  it("has a proxy matcher entry for every protected href", () => {
    // npm test runs from the repo root.
    const proxy = readFileSync(join(process.cwd(), "src", "proxy.ts"), "utf8");
    for (const href of DASHBOARD_HREFS) {
      assert.ok(proxy.includes(`"${href}/:path*"`), `proxy.ts matcher is missing ${href}`);
    }
  });
});
