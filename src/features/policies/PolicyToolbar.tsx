"use client";

import { FilterChips } from "@/components/ui/FilterChips";
import { SelectField } from "@/components/ui/SelectField";
import { SORT_OPTIONS, type ListingQuery, type SortKey, type StatusFilter } from "./policyListing";
import type { AgentPolicy } from "./types";

type AgentStatus = AgentPolicy["agentStatus"];

const STATUS_FILTERS: readonly StatusFilter[] = ["ALL", "ACTIVE", "PAUSED", "REVOKED"];
const STATUS_LABEL: Record<AgentStatus, string> = { ACTIVE: "Active", PAUSED: "Paused", REVOKED: "Revoked" };

type Props = {
  query: ListingQuery;
  onChange: (patch: Partial<ListingQuery>) => void;
  /** Counts across ALL loaded rows, so each chip shows what it would reveal. */
  counts: Record<AgentStatus, number>;
  total: number;
  attentionCount: number;
  narrowed: boolean;
  onClear: () => void;
};

/** Search, status chips, attention toggle and sort. Controlled: the page owns the state. */
export function PolicyToolbar({ query, onChange, counts, total, attentionCount, narrowed, onClear }: Props) {
  return (
    <div className="space-y-4">
      <div className="grid items-end gap-3 md:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="grid gap-1.5">
          <label htmlFor="policy-search" className="text-sm font-semibold">
            Search
          </label>
          <div className="relative">
            <input
              id="policy-search"
              type="search"
              value={query.search}
              onChange={(event) => onChange({ search: event.target.value })}
              placeholder="Search by agent name, agent ID or policy hash"
              autoComplete="off"
              className="ui-field min-h-11 w-full rounded-xl border border-white/80 bg-white/70 pr-11 pl-3.5 text-base text-ink shadow-[inset_0_1px_2px_#192b7810] outline-none transition focus:border-brand-indigo focus:shadow-[0_0_0_3px_#5267ba24] sm:text-sm [&::-webkit-search-cancel-button]:appearance-none"
            />
            {query.search !== "" ? (
              <button
                type="button"
                onClick={() => onChange({ search: "" })}
                aria-label="Clear search"
                className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-xl text-lg text-brand-muted transition hover:text-brand-indigo"
              >
                <span aria-hidden="true">×</span>
              </button>
            ) : null}
          </div>
        </div>

        <SelectField
          label="Sort by"
          value={query.sort}
          onChange={(event) => onChange({ sort: event.target.value as SortKey })}
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </SelectField>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <FilterChips
          label="Filter policies by agent status"
          value={query.status}
          onChange={(status) => onChange({ status })}
          options={STATUS_FILTERS.map((key) => ({
            value: key,
            label: key === "ALL" ? "All" : STATUS_LABEL[key],
            count: key === "ALL" ? total : counts[key],
          }))}
        />
        <button
          type="button"
          aria-pressed={query.attention}
          onClick={() => onChange({ attention: !query.attention })}
          className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm transition md:min-h-10 ${
            query.attention
              ? "border-transparent bg-[linear-gradient(135deg,#192b78,#2f3f8c)] font-semibold text-white"
              : "glass border-[#d5dcf0] text-brand-indigo hover:brightness-[1.02]"
          }`}
        >
          Needs attention ({attentionCount})
        </button>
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
    </div>
  );
}
