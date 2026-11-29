import assert from "node:assert/strict";
import test from "node:test";
import { mapCatalogToServices } from "./mapCatalog";
import { INITIAL_SERVICES } from "./mockProviders";
import {
  DEFAULT_QUERY,
  catalogView,
  categoriesOf,
  hasPrice,
  isNarrowed,
  isUncovered,
  listServices,
  needsAttention,
  parseOpenService,
  parseQuery,
  priceLabel,
  toSearchString,
} from "./serviceListing";

const ids = (list: { id: string }[]) => list.map((s) => s.id);

test("needsAttention flags unverified, unhealthy, and allowed-but-uncovered services", () => {
  const flagged = INITIAL_SERVICES.filter(needsAttention).map((s) => s.id);
  assert.deepEqual(flagged.sort(), ["svc_lumen_brief", "svc_lumen_report", "svc_shadow_export"]);
});

test("a not-allowed, uncovered but verified and healthy service is not flagged", () => {
  const service = { ...INITIAL_SERVICES[0], allowed: false, coveredByPolicy: false };
  assert.equal(needsAttention(service), false);
});

test("unknown coverage (live rows) is never treated as uncovered", () => {
  const unknown = { ...INITIAL_SERVICES[0], allowed: true, coveredByPolicy: undefined };
  assert.equal(isUncovered(unknown), false);
  assert.equal(isUncovered({ ...unknown, coveredByPolicy: false }), true);
  assert.equal(isUncovered({ ...unknown, coveredByPolicy: false, allowed: false }), false);
});

test("live catalog rows leave coverage unknown", () => {
  const [row] = mapCatalogToServices(
    [{ id: "p1", name: "P", verified: true } as never],
    [{ id: "s1", providerId: "p1", name: "S", externalKey: "k", network: "eip155:1", payTo: "0x", status: "ACTIVE", settledCount: 0, failedCount: 0 } as never],
  );
  assert.equal(row.allowed, true);
  assert.equal(row.coveredByPolicy, undefined);
  assert.equal(needsAttention(row), false);
});

test("default sort puts services needing attention first", () => {
  const list = listServices(INITIAL_SERVICES, DEFAULT_QUERY);
  const firstClean = list.findIndex((s) => !needsAttention(s));
  assert.ok(list.slice(0, firstClean).every(needsAttention));
  assert.ok(list.slice(firstClean).every((s) => !needsAttention(s)));
});

test("search matches service, provider, category and endpoint, case-insensitively", () => {
  assert.deepEqual(ids(listServices(INITIAL_SERVICES, { ...DEFAULT_QUERY, search: "  SHADOW " })), ["svc_shadow_export"]);
  assert.deepEqual(ids(listServices(INITIAL_SERVICES, { ...DEFAULT_QUERY, search: "lumen-reports.example" })).sort(), [
    "svc_lumen_brief",
    "svc_lumen_report",
  ]);
  assert.equal(listServices(INITIAL_SERVICES, { ...DEFAULT_QUERY, search: "nothing-like-this" }).length, 0);
});

test("allowed, category and attention filters combine", () => {
  const query = { ...DEFAULT_QUERY, allowed: "NOT_ALLOWED" as const, category: "Reports" };
  assert.deepEqual(ids(listServices(INITIAL_SERVICES, query)), ["svc_lumen_brief"]);
  assert.deepEqual(
    ids(listServices(INITIAL_SERVICES, { ...DEFAULT_QUERY, attention: true, category: "Data" })),
    ["svc_shadow_export"],
  );
});

test("price sorts compare numbers, not strings", () => {
  const asc = listServices(INITIAL_SERVICES, { ...DEFAULT_QUERY, sort: "price-asc" });
  assert.deepEqual(asc.map((s) => s.price), ["0.10", "0.25", "3.00", "6.50", "12.00", "40.00"]);
  const desc = listServices(INITIAL_SERVICES, { ...DEFAULT_QUERY, sort: "price-desc" });
  assert.equal(desc[0].price, "40.00");
});

test("listServices does not mutate its input", () => {
  const before = ids([...INITIAL_SERVICES]);
  listServices(INITIAL_SERVICES, { ...DEFAULT_QUERY, sort: "price-desc" });
  assert.deepEqual(ids([...INITIAL_SERVICES]), before);
});

test("categoriesOf is distinct and alphabetical", () => {
  assert.deepEqual(categoriesOf(INITIAL_SERVICES), ["Data", "Reports", "Search"]);
});

test("isNarrowed ignores sort but counts search and filters", () => {
  assert.equal(isNarrowed({ ...DEFAULT_QUERY, sort: "price-asc" }), false);
  assert.equal(isNarrowed({ ...DEFAULT_QUERY, search: " " }), false);
  assert.equal(isNarrowed({ ...DEFAULT_QUERY, search: "a" }), true);
  assert.equal(isNarrowed({ ...DEFAULT_QUERY, attention: true }), true);
  assert.equal(isNarrowed({ ...DEFAULT_QUERY, category: "Data" }), true);
});

test("the open service id is carried in the URL", () => {
  const qs = toSearchString(DEFAULT_QUERY, "svc_acme_news");
  assert.equal(qs, "service=svc_acme_news");
  assert.equal(parseOpenService(new URLSearchParams(qs)), "svc_acme_news");
  assert.equal(parseOpenService(new URLSearchParams("")), null);
});

test("URL round-trips non-default values and ignores junk", () => {
  const query = {
    search: "acme",
    allowed: "ALLOWED" as const,
    category: "Data",
    attention: true,
    uncovered: false,
    sort: "price-desc" as const,
  };
  assert.deepEqual(parseQuery(new URLSearchParams(toSearchString(query))), query);
  assert.equal(toSearchString(DEFAULT_QUERY), "");
  assert.deepEqual(parseQuery(new URLSearchParams("show=EVIL&sort=nope")), DEFAULT_QUERY);
});

test("catalogView: a failed load with nothing loaded is 'failed', never 'empty'", () => {
  // The list is unknown, not empty. Saying "No services yet" would contradict the error notice.
  assert.equal(catalogView({ loading: false, failed: true, total: 0, visible: 0 }), "failed");
  assert.equal(catalogView({ loading: false, failed: false, total: 0, visible: 0 }), "empty");
});

test("catalogView: loading wins, then no-match, then list", () => {
  assert.equal(catalogView({ loading: true, failed: false, total: 0, visible: 0 }), "loading");
  assert.equal(catalogView({ loading: true, failed: true, total: 0, visible: 0 }), "loading");
  assert.equal(catalogView({ loading: false, failed: false, total: 6, visible: 0 }), "no-match");
  assert.equal(catalogView({ loading: false, failed: false, total: 6, visible: 3 }), "list");
});

test("catalogView: a failed reload keeps showing the services already loaded", () => {
  assert.equal(catalogView({ loading: false, failed: true, total: 6, visible: 6 }), "list");
});

test("an unknown price shows a bare dash, never a dash with an asset", () => {
  const base = INITIAL_SERVICES[0];
  const unknown = { ...base, price: "—", asset: "USDC" };
  assert.equal(hasPrice(unknown), false);
  assert.equal(priceLabel(unknown), "—");
  const known = { ...base, price: "0.10", asset: "USDC" };
  assert.equal(hasPrice(known), true);
  assert.equal(priceLabel(known), "0.10 USDC");
});

test("uncovered filter keeps only explicit uncovered active services", () => {
  const uncovered = listServices(INITIAL_SERVICES, { ...DEFAULT_QUERY, uncovered: true });
  assert.ok(uncovered.every((s) => s.allowed && s.coveredByPolicy === false));
});

test("uncovered narrows and serializes to the URL", () => {
  const query = { ...DEFAULT_QUERY, uncovered: true };
  assert.equal(isNarrowed(query), true);
  assert.equal(toSearchString(query), "uncovered=1");
  assert.equal(parseQuery({ get: (n) => (n === "uncovered" ? "1" : null) }).uncovered, true);
});
