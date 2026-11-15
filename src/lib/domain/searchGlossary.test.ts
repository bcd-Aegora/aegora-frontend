import assert from "node:assert/strict";
import test from "node:test";
import { searchGlossary } from "./searchGlossary";

test("empty or whitespace queries return nothing", () => {
  assert.deepEqual(searchGlossary(""), []);
  assert.deepEqual(searchGlossary("   "), []);
});

test("matches a term, case-insensitively, with the id, term and meaning", () => {
  const hits = searchGlossary("ANCHORED");
  assert.equal(hits[0].id, "anchored");
  assert.equal(hits[0].term, "Anchored hash");
  assert.match(hits[0].meaning, /blockchain/);
});

test("term matches come before meaning-only matches", () => {
  const hits = searchGlossary("policy");
  assert.equal(hits[0].term, "Policy");
  const meaningOnly = hits.findIndex((h) => !h.term.toLowerCase().includes("policy"));
  const lastTerm = hits.map((h) => h.term.toLowerCase().includes("policy")).lastIndexOf(true);
  assert.ok(meaningOnly === -1 || meaningOnly > lastTerm);
});

test("matches words that only appear in the meaning", () => {
  const ids = searchGlossary("blockchain").map((h) => h.id);
  assert.ok(ids.includes("network"));
});

test("no match returns an empty list", () => {
  assert.deepEqual(searchGlossary("zzzzqqq"), []);
});

test("results are capped by the limit and never repeat an entry", () => {
  const hits = searchGlossary("a", 3);
  assert.equal(hits.length, 3);
  assert.equal(new Set(hits.map((h) => h.id)).size, 3);
  assert.equal(searchGlossary("a").length <= 4, true);
});
