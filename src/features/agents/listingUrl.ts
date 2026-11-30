import { DEFAULT_QUERY, SORT_OPTIONS, type ListingQuery } from "./agentListing";

/**
 * The list view as an address: `?status=paused&page=2`. Anything at its default is left out, and
 * anything unrecognised is ignored, because people can type or share these.
 */
const SEARCH_LIMIT = 80;
const STATUSES = ["ACTIVE", "PAUSED", "REVOKED"] as const;

export function listingSearch(query: ListingQuery, page: number): string {
  const params = new URLSearchParams();
  if (query.search.trim() !== "") params.set("q", query.search);
  if (query.status !== "ALL") params.set("status", query.status.toLowerCase());
  if (query.network !== "ALL") params.set("network", query.network);
  if (query.needsRules) params.set("rules", "missing");
  if (query.sort !== DEFAULT_QUERY.sort) params.set("sort", query.sort);
  if (page > 1) params.set("page", String(page));
  const text = params.toString();
  return text === "" ? "" : `?${text}`;
}

export function listingFromSearch(search: string): { query: ListingQuery; page: number } {
  const params = new URLSearchParams(search);
  const status = STATUSES.find((value) => value.toLowerCase() === params.get("status"));
  const sort = SORT_OPTIONS.find((option) => option.value === params.get("sort"))?.value;
  const page = params.get("page") ?? "";
  return {
    query: {
      search: (params.get("q") ?? "").slice(0, SEARCH_LIMIT),
      status: status ?? DEFAULT_QUERY.status,
      network: params.get("network") || DEFAULT_QUERY.network,
      needsRules: params.get("rules") === "missing",
      sort: sort ?? DEFAULT_QUERY.sort,
    },
    page: /^[1-9]\d*$/.test(page) ? Number(page) : 1,
  };
}
