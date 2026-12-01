"use client";

import { useState } from "react";
import {
  Button,
  CategoryIcon,
  ClearFilters,
  FilterChips,
  ListIcon,
  MenuSelect,
  SearchBox,
  SortIcon,
  Toolbar,
  ToggleChip,
  ViewSwitch,
} from "@/components/ui";
import { SORT_OPTIONS, activeFilterCount, type ListingQuery, type StatusFilter } from "./policyListing";
import type { PolicyView } from "./policyView";
import type { AgentPolicy } from "./types";

type AgentStatus = AgentPolicy["agentStatus"];

const STATUS_FILTERS: readonly StatusFilter[] = ["ALL", "ACTIVE", "PAUSED", "REVOKED"];
const STATUS_LABEL: Record<AgentStatus, string> = { ACTIVE: "Active", PAUSED: "Paused", REVOKED: "Revoked" };

const VIEWS = [
  { value: "cards", label: "Cards", icon: <CategoryIcon /> },
  { value: "list", label: "List", icon: <ListIcon /> },
] as const;

type Props = {
  query: ListingQuery;
  onChange: (patch: Partial<ListingQuery>) => void;
  counts: Record<AgentStatus, number>;
  total: number;
  attentionCount: number;
  narrowed: boolean;
  onClear: () => void;
  view: PolicyView;
  onViewChange: (view: PolicyView) => void;
};

export function PolicyToolbar({
  query,
  onChange,
  counts,
  total,
  attentionCount,
  narrowed,
  onClear,
  view,
  onViewChange,
}: Props) {
  const [open, setOpen] = useState(false);
  const applied = activeFilterCount(query);
  const folded = open ? "flex" : "hidden md:flex";

  return (
    <Toolbar>
      <div className="flex w-full flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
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
            aria-controls="policy-filters policy-view-controls"
            onClick={() => setOpen((value) => !value)}
          >
            Filters{applied > 0 ? ` (${applied})` : ""}
          </Button>
        </div>

        <div
          id="policy-filters"
          className={`min-w-0 flex-wrap items-center gap-x-3 gap-y-2 md:flex-1 md:basis-[34rem] ${folded}`}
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

        <div
          id="policy-view-controls"
          className={`w-full flex-col gap-3 md:ml-auto md:w-auto md:flex-row md:items-center ${folded}`}
        >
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
          <ViewSwitch label="Choose a view" options={VIEWS} value={view} onChange={onViewChange} />
        </div>
      </div>
    </Toolbar>
  );
}
