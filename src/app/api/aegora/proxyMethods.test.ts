import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// A method missing from this module makes Next answer 405 before any handler runs, so the
// browser sees "Method Not Allowed" instead of the API's own answer.
const ROUTE = join(process.cwd(), "src", "app", "api", "aegora", "[...path]", "route.ts");
const METHODS = ["GET", "POST", "PATCH", "DELETE"];

const source = readFileSync(ROUTE, "utf8");

for (const method of METHODS) {
  test(`the API proxy forwards ${method}`, () => {
    assert.match(source, new RegExp(`export const ${method} = forward;`));
  });
}
