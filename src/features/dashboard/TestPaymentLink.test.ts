import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import { TestPaymentLink } from "./TestPaymentLink";

test("links roles that can run test payments to the console that sends them", () => {
  assert.equal(can("owner", WorkspacePermissions.PREFLIGHT_RUN), true);
  const html = renderToStaticMarkup(createElement(TestPaymentLink, { role: "owner" }));
  assert.match(html, /href="\/developers"/);
  assert.match(html, /Open the payment console/);
});

test("renders nothing for roles that cannot run test payments", () => {
  assert.equal(can("reviewer", WorkspacePermissions.PREFLIGHT_RUN), false);
  const html = renderToStaticMarkup(createElement(TestPaymentLink, { role: "reviewer" }));
  assert.equal(html, "");
});
