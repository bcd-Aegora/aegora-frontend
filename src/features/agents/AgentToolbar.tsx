"use client";

import { useEffect, useRef } from "react";
import { FilterChips } from "@/components/ui/FilterChips";
import { MenuSelect } from "@/components/ui/MenuSelect";
import { SORT_OPTIONS, type ListingQuery } from "./agentListing";
import { STATUS_LABEL } from "./statusStyles";
import type { AgentStatus } from "./types";

const STATUS_FILTERS: readonly (AgentStatus | "ALL")[] = ["ALL", "ACTIVE", "PAUSED", "REVOKED"];

type Props = {
  query: ListingQuery;
  onChange: (patch: Partial<ListingQuery>) => void;
  /** Status counts across ALL loaded agents, so the chips show what each filter would reveal. */
  counts: Record<AgentStatus, number>;
  total: number;
  /** Distinct networks. The network filter only renders when there is a real choice. */
  networks: readonly string[];
  narrowed: boolean;
  onClear: () => void;
};

const iconProps = {
  "aria-hidden": true,
  viewBox: "0 0 16 16",
  className: "h-4 w-4",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const SortIcon = () => (
  <svg {...iconProps}>
    <path d="M5 13V3m0 0L2.5 5.5M5 3l2.5 2.5M11 3v10m0 0 2.5-2.5M11 13l-2.5-2.5" />
  </svg>
);
const NetworkIcon = () => (
  <svg {...iconProps}>
    <circle cx="8" cy="8" r="5.5" />
    <path d="M2.5 8h11M8 2.5c2 2 2 9 0 11M8 2.5c-2 2-2 9 0 11" />
  </svg>
);
const SearchIcon = () => (
  <svg {...iconProps}>
    <circle cx="7" cy="7" r="4.5" />
    <path d="m10.5 10.5 3 3" />
  </svg>
);

/** True when a key press is going into something the user is typing in. */
function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

/** Search, sort and filters for the agent list. Controlled: the page owns the state. */
export function AgentToolbar({ query, onChange, counts, total, networks, narrowed, onClear }: Props) {
  const searchRef = useRef<HTMLInputElement>(null);

  // "/" jumps to search, as on most dashboards, unless the user is already typing somewhere.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) return;
      if (isTypingTarget(event.target)) return;
      event.preventDefault();
      searchRef.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div className="glass flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-[1.5rem] p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <FilterChips
          label="Filter agents by status"
          value={query.status}
          onChange={(status) => onChange({ status })}
          options={STATUS_FILTERS.map((key) => ({
            value: key,
            label: key === "ALL" ? "All" : STATUS_LABEL[key],
            count: key === "ALL" ? total : counts[key],
          }))}
        />
        {narrowed ? (
          <button
            type="button"
            onClick={onClear}
            className="min-h-11 rounded-md px-1 text-sm font-semibold text-brand-indigo underline-offset-4 hover:underline md:min-h-10"
          >
            Clear filters
          </button>
        ) : null}
      </div>

      <div className="flex w-full flex-col gap-3 md:w-auto md:flex-row md:items-center">
        <div className="relative min-w-0 md:w-56">
          <label htmlFor="agent-search" className="sr-only">
            Search agents by name or ID
          </label>
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-brand-muted">
            <SearchIcon />
          </span>
          <input
            ref={searchRef}
            id="agent-search"
            type="search"
            value={query.search}
            onChange={(event) => onChange({ search: event.target.value })}
            onKeyDown={(event) => {
              if (event.key === "Escape" && query.search !== "") {
                event.preventDefault();
                onChange({ search: "" });
              }
            }}
            placeholder="Search by name or agent ID"
            autoComplete="off"
            className="ui-field min-h-11 w-full rounded-full border border-[#d5dcf0] bg-white/70 pr-11 pl-10 text-base text-ink shadow-[inset_0_1px_2px_#192b7810] outline-none transition focus:border-brand-indigo focus:shadow-[0_0_0_3px_#5267ba24] sm:text-sm md:min-h-10 [&::-webkit-search-cancel-button]:appearance-none"
          />
          {query.search !== "" ? (
            <button
              type="button"
              onClick={() => {
                onChange({ search: "" });
                searchRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-full text-lg text-brand-muted transition hover:text-brand-indigo"
            >
              <span aria-hidden="true">×</span>
            </button>
          ) : (
            <kbd
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3.5 hidden -translate-y-1/2 rounded-md border border-[#d5dcf0] bg-white/80 px-1.5 font-mono text-[0.7rem] text-brand-muted md:block"
            >
              /
            </kbd>
          )}
        </div>

        <div className={`grid gap-3 md:flex ${networks.length > 1 ? "grid-cols-2" : ""}`}>
          {networks.length > 1 ? (
            <MenuSelect
              label="Network"
              icon={<NetworkIcon />}
              value={query.network}
              onChange={(network) => onChange({ network })}
              options={[{ value: "ALL", label: "All" }, ...networks.map((n) => ({ value: n, label: n }))]}
              className="md:w-48"
              align="right"
            />
          ) : null}
          <MenuSelect
            label="Sort"
            icon={<SortIcon />}
            value={query.sort}
            onChange={(sort) => onChange({ sort })}
            options={SORT_OPTIONS}
            className="md:w-56"
            align="right"
          />
        </div>
      </div>

    </div>
  );
}
