"use client";

import { ClearFilters, FilterChips, MenuSelect, SearchBox, SortIcon, ToggleChip, Toolbar } from "@/components/ui";
import { SORT_OPTIONS, type ListingQuery, type StatusFilter } from "./policyListing";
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
    <Toolbar>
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
        <ToggleChip pressed={query.attention} onClick={() => onChange({ attention: !query.attention })}>
          Needs attention ({attentionCount})
        </ToggleChip>
        {narrowed ? <ClearFilters onClick={onClear} /> : null}
      </div>

      <div className="flex w-full flex-col gap-3 md:w-auto md:flex-row md:items-center">
        <SearchBox
          label="Search policies by agent name, agent ID or policy hash"
          value={query.search}
          onChange={(search) => onChange({ search })}
          placeholder="Search agent or hash"
          className="md:w-60"
        />
        <MenuSelect
          label="Sort"
          icon={<SortIcon />}
          hideLabel
          value={query.sort}
          onChange={(sort) => onChange({ sort })}
          options={SORT_OPTIONS}
          className="md:w-60"
          align="right"
        />
      </div>
    </Toolbar>
  );
}
