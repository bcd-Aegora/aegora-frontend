import { formatAmount, toNumber } from "@/lib/format";
import type { Service } from "./types";

export type AllowedFilter = "ALL" | "ALLOWED" | "NOT_ALLOWED";
export type SortKey = "attention" | "name-asc" | "price-asc" | "price-desc" | "provider";

export const SORT_OPTIONS: readonly { value: SortKey; label: string }[] = [
  { value: "attention", label: "Needs attention first" },
  { value: "name-asc", label: "Service A–Z" },
  { value: "provider", label: "Provider A–Z" },
  { value: "price-asc", label: "Price (low to high)" },
  { value: "price-desc", label: "Price (high to low)" },
];

/** "ALL" is the unfiltered category; real categories come from the data, so this is just a string. */
export const ALL_CATEGORIES = "ALL";

export type ListingQuery = {
  search: string;
  allowed: AllowedFilter;
  category: string;
  attention: boolean;
  uncovered: boolean;
  sort: SortKey;
};

export const DEFAULT_QUERY: ListingQuery = {
  search: "",
  allowed: "ALL",
  category: ALL_CATEGORIES,
  attention: false,
  uncovered: false,
  sort: "attention",
};

const ALLOWED_FILTERS: readonly AllowedFilter[] = ["ALL", "ALLOWED", "NOT_ALLOWED"];
const SORTS: readonly SortKey[] = SORT_OPTIONS.map((option) => option.value);

export type CatalogView = "loading" | "failed" | "empty" | "no-match" | "list";

/**
 * Which body the catalog shows. A failed load with nothing loaded is "failed", not "empty": the
 * list is unknown, and "No services yet" would contradict the error notice above it.
 */
export function catalogView(state: {
  loading: boolean;
  failed: boolean;
  total: number;
  visible: number;
}): CatalogView {
  if (state.loading) return "loading";
  if (state.total === 0) return state.failed ? "failed" : "empty";
  return state.visible === 0 ? "no-match" : "list";
}

/** The live catalog has no price yet and sends "—". Only a value with digits is a real price. */
export const hasPrice = (service: Service): boolean => /\d/.test(service.price);

/** "0.10 USDC" for a real price, a bare "—" when unknown: never "— USDC", which reads like an amount. */
export const priceLabel = (service: Service): string =>
  hasPrice(service) ? formatAmount(service.price, service.asset) : "—";

/** Allowing or paying this service is riskier than usual: unverified identity or a service that is not healthy. */
export const isRisky = (service: Service): boolean =>
  service.verification !== "VERIFIED" || service.health !== "HEALTHY";

/**
 * Worth a person's eyes: it is risky, or agents may pay it while no active policy mentions it.
 * The browser does not recompute policy coverage: only an explicit `false` counts as uncovered,
 * and unknown (undefined) never does.
 */
export const isUncovered = (service: Service): boolean =>
  service.allowed && service.coveredByPolicy === false;

export const needsAttention = (service: Service): boolean => isRisky(service) || isUncovered(service);

const byName = (a: Service, b: Service) =>
  a.name.localeCompare(b.name, "en", { sensitivity: "base" }) || a.id.localeCompare(b.id);
const byProvider = (a: Service, b: Service) =>
  a.providerName.localeCompare(b.providerName, "en", { sensitivity: "base" }) || byName(a, b);

function matchesSearch(service: Service, search: string): boolean {
  const needle = search.trim().toLowerCase();
  if (needle === "") return true;
  return [service.name, service.providerName, service.category, service.endpoint, service.id].some((field) =>
    field.toLowerCase().includes(needle),
  );
}

/** Distinct categories, alphabetical, for the category select. */
export function categoriesOf(services: readonly Service[]): string[] {
  return [...new Set(services.map((service) => service.category))].sort((a, b) =>
    a.localeCompare(b, "en", { sensitivity: "base" }),
  );
}

/** Filter, search and sort. Returns a new array; the input is never mutated. */
export function listServices(services: readonly Service[], query: ListingQuery): Service[] {
  const compare: Record<SortKey, (a: Service, b: Service) => number> = {
    attention: (a, b) => Number(needsAttention(b)) - Number(needsAttention(a)) || byProvider(a, b),
    "name-asc": byName,
    provider: byProvider,
    "price-asc": (a, b) => toNumber(a.price) - toNumber(b.price) || byName(a, b),
    "price-desc": (a, b) => toNumber(b.price) - toNumber(a.price) || byName(a, b),
  };
  return services
    .filter(
      (service) =>
        (query.allowed === "ALL" || (query.allowed === "ALLOWED" ? service.allowed : !service.allowed)) &&
        (query.category === ALL_CATEGORIES || service.category === query.category) &&
        (!query.attention || needsAttention(service)) &&
        (!query.uncovered || isUncovered(service)) &&
        matchesSearch(service, query.search),
    )
    .sort(compare[query.sort]);
}

/** True when search or a filter hides rows. Sort only reorders, so it does not count. */
export function isNarrowed(query: ListingQuery): boolean {
  return (
    query.allowed !== "ALL" ||
    query.category !== ALL_CATEGORIES ||
    query.attention ||
    query.uncovered ||
    query.search.trim() !== ""
  );
}

type ParamReader = { get(name: string): string | null };

/** Reads a query from the URL; anything missing or unrecognised falls back to the default. */
export function parseQuery(params: ParamReader): ListingQuery {
  const allowed = params.get("show");
  const sort = params.get("sort");
  return {
    search: params.get("q") ?? DEFAULT_QUERY.search,
    allowed: ALLOWED_FILTERS.includes(allowed as AllowedFilter) ? (allowed as AllowedFilter) : DEFAULT_QUERY.allowed,
    category: params.get("category") || DEFAULT_QUERY.category,
    attention: params.get("attention") === "1",
    uncovered: params.get("uncovered") === "1",
    sort: SORTS.includes(sort as SortKey) ? (sort as SortKey) : DEFAULT_QUERY.sort,
  };
}

export function parseOpenService(params: ParamReader): string | null {
  const id = params.get("service");
  return id ? id : null;
}

/** Query string (no leading "?") holding only the non-default values. Empty string when all default. */
export function toSearchString(query: ListingQuery, openServiceId: string | null = null): string {
  const out = new URLSearchParams();
  if (query.search !== DEFAULT_QUERY.search) out.set("q", query.search);
  if (query.allowed !== DEFAULT_QUERY.allowed) out.set("show", query.allowed);
  if (query.category !== DEFAULT_QUERY.category) out.set("category", query.category);
  if (query.attention) out.set("attention", "1");
  if (query.uncovered) out.set("uncovered", "1");
  if (query.sort !== DEFAULT_QUERY.sort) out.set("sort", query.sort);
  if (openServiceId) out.set("service", openServiceId);
  return out.toString();
}
