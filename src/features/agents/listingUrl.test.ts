import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEFAULT_QUERY } from "./agentListing";
import { listingFromSearch, listingSearch } from "./listingUrl";

describe("listingSearch", () => {
  it("is empty for the default view, so the plain address stays plain", () => {
    assert.equal(listingSearch(DEFAULT_QUERY, 1), "");
  });

  it("writes only what differs from the default", () => {
    assert.equal(listingSearch({ ...DEFAULT_QUERY, status: "PAUSED" }, 3), "?status=paused&page=3");
    assert.equal(listingSearch({ ...DEFAULT_QUERY, needsRules: true }, 1), "?rules=missing");
    assert.equal(listingSearch({ ...DEFAULT_QUERY, sort: "name-asc" }, 1), "?sort=name-asc");
  });

  it("drops a search made only of spaces", () => {
    assert.equal(listingSearch({ ...DEFAULT_QUERY, search: "   " }, 1), "");
  });
});

describe("listingFromSearch", () => {
  it("gives the default view for an empty address", () => {
    assert.deepEqual(listingFromSearch(""), { query: DEFAULT_QUERY, page: 1 });
  });

  it("restores everything that was written", () => {
    const query = {
      status: "ACTIVE",
      network: "Base Sepolia",
      search: "research bot & co",
      needsRules: true,
      sort: "recent",
    } as const;
    assert.deepEqual(listingFromSearch(listingSearch(query, 4)), { query, page: 4 });
  });

  it("keeps a trailing space while a person is still typing", () => {
    const query = { ...DEFAULT_QUERY, search: "research " };
    assert.equal(listingFromSearch(listingSearch(query, 1)).query.search, "research ");
  });

  it("ignores values it does not understand", () => {
    const read = listingFromSearch("?status=deleted&sort=price&rules=all&page=two&extra=1");
    assert.deepEqual(read, { query: DEFAULT_QUERY, page: 1 });
  });

  it("accepts only whole pages from one upwards", () => {
    for (const raw of ["0", "-3", "1.5", "", "1e3"]) {
      assert.equal(listingFromSearch(`?page=${raw}`).page, 1, raw);
    }
    assert.equal(listingFromSearch("?page=12").page, 12);
  });

  it("shortens a very long search", () => {
    assert.equal(listingFromSearch(`?q=${"a".repeat(500)}`).query.search.length, 80);
  });
});
