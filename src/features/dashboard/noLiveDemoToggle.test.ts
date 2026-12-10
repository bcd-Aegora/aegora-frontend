import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// Live workspaces must never be switchable to browser-only sample data
// (docs/specs/2026-12-10-remove-live-demo-toggles-design.md).
const PAGES = [
  "src/features/approvals/ApprovalsPage.tsx",
  "src/features/providers/ServicesPage.tsx",
  "src/features/transactions/TransactionsPage.tsx",
  "src/features/trust/TrustPage.tsx",
];

const FORBIDDEN = [/Try demo/, /useF17DemoView/, /mode-v1/, /demoModeKey/, /switchDemoMode|switchCatalogMode/];

for (const page of PAGES) {
  test(`${page} cannot switch a live workspace to sample data`, () => {
    const source = readFileSync(join(process.cwd(), page), "utf8");
    for (const pattern of FORBIDDEN) assert.doesNotMatch(source, pattern);
  });
}

test("the saved demo-view preference hook is gone", () => {
  assert.equal(existsSync(join(process.cwd(), "src/features/transactions/demoViewPreference.ts")), false);
});
