import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FilterResultStrip } from "./FilterResultStrip";

test("hides when nothing is narrowed", () => {
  const html = renderToStaticMarkup(
    createElement(FilterResultStrip, { shown: 5, total: 5, onClear: () => undefined }),
  );
  assert.equal(html, "");
});

test("shows count chips and clear when narrowed", () => {
  const html = renderToStaticMarkup(
    createElement(FilterResultStrip, {
      shown: 2,
      total: 5,
      chips: [{ id: "risk", label: "Flagged" }],
      onClear: () => undefined,
    }),
  );
  assert.match(html, /Showing 2 of 5/);
  assert.match(html, /Flagged/);
  assert.match(html, /Clear search and filters/);
});
