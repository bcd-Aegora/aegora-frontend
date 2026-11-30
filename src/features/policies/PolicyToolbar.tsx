"use client";

import { useState } from "react";
import {
  Button,
  ClearFilters,
  FilterChips,
  MenuSelect,
  SearchBox,
  SortIcon,
  Toolbar,
  ToggleChip,
} from "@/components/ui";
import { SORT_OPTIONS, activeFilterCount, type ListingQuery, type StatusFilter } from "./policyListing";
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
  const [open, setOpen] = useState(false);
  const applied = activeFilterCount(query);
  const folded = open ? "flex" : "hidden md:flex";

  return (
    <Toolbar>
      <div className="flex w-full flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-between">
        <div className="flex gap-2 md:w-64">
          <SearchBox
            label="Search by agent name, agent ID or policy hash"
            value={query.search}
            onChange={(search) => onChange({ search })}
            placeholder="Search agent or hash"
            className="flex-1"
          />
          <Button
            variant="secondary"
            className="shrink-0 !border-brand-indigo/30 md:hidden"
            aria-expanded={open}
            aria-controls="policy-filters"
            onClick={() => setOpen((value) => !value)}
          >
            Filters{applied > 0 ? ` (${applied})` : ""}
          </Button>
        </div>

        <div
          id="policy-filters"
          className={`min-w-0 flex-wrap items-center gap-x-3 gap-y-2 md:flex-1 ${folded}`}
        >
          <FilterChips
            label="Filter by agent status"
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

        <div className={`${folded} w-full md:w-auto md:justify-end`}>
          <MenuSelect
            label="Sort"
            icon={<SortIcon />}
            hideLabel
            value={query.sort}
            onChange={(sort) => onChange({ sort })}
            options={SORT_OPTIONS}
            className="w-full md:w-56"
            align="right"
          />
        </div>
      </div>
    </Toolbar>
  );
}
