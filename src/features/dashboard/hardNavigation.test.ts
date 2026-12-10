import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import HardLink from "@/components/ui/HardLink";

/** A client navigation reuses the view already on screen, so console links load the whole page. */
test("a console link renders an anchor that loads the whole page", () => {
  const html = renderToStaticMarkup(createElement(HardLink, { href: "/agents" }, "Agents"));
  assert.equal(html, '<a href="/agents">Agents</a>');
});

const CLIENT_LINK = 'from "next/link"';

/**
 * Marketing, portal-story and auth pages are not console data views. Auth keeps a client transition
 * between sign in and sign up, so the sign-in cover animation can finish.
 */
const ALLOWED = ["features/marketing/", "features/portal-story/", "features/auth/"];
const SELF = "features/dashboard/hardNavigation.test.ts";

/** Every console visit must fetch current data, so no console file may reach the client router. */
test("no console file links through the client router", () => {
  const root = join(process.cwd(), "src");
  const files = readdirSync(root, { recursive: true, encoding: "utf8" })
    .map((entry) => entry.split("\\").join("/"))
    .filter((entry) => entry.endsWith(".ts") || entry.endsWith(".tsx"))
    .filter((entry) => entry !== SELF)
    .filter((entry) => !ALLOWED.some((prefix) => entry.startsWith(prefix)));
  const offenders = files.filter((entry) => readFileSync(join(root, entry), "utf8").includes(CLIENT_LINK));
  assert.deepEqual(offenders, []);
});
