"use client";

import { type ReactNode, useState } from "react";
import {
  Button,
  CategoryIcon,
  ClearFilters,
  FilterChips,
  ListIcon,
  MenuSelect,
  NetworkIcon,
  SearchBox,
  SortIcon,
  Toolbar,
  ToggleChip,
  ViewSwitch,
} from "@/components/ui";
import { SORT_OPTIONS, activeFilters, type ListingQuery } from "./agentListing";
import type { AgentView } from "./agentView";
import { STATUS_LABEL } from "./statusStyles";
import type { AgentStatus } from "./types";

const VIEWS = [
  { value: "cards", label: "Cards", icon: <CategoryIcon /> },
  { value: "list", label: "List", icon: <ListIcon /> },
] as const;

const STATUS_FILTERS: readonly (AgentStatus | "ALL")[] = ["ALL", "ACTIVE", "PAUSED", "REVOKED"];

type Props = {
  query: ListingQuery;
  onChange: (patch: Partial<ListingQuery>) => void;
  /** Status counts across ALL loaded agents, so the chips show what each filter would reveal. */
  counts: Record<AgentStatus, number>;
  total: number;
  /** Agents known to have no spending rules. */
  missingRules: number;
  /** Distinct networks. The network filter only renders when there is a real choice. */
  networks: readonly string[];
  narrowed: boolean;
  onClear: () => void;
  view: AgentView;
  onViewChange: (view: AgentView) => void;
  /** The one-line summary, when something needs attention. */
  summary?: ReactNode;
};

/**
 * Search, sort, filters and layout for the agent list. Controlled: the page owns the state.
 * On a phone everything except search and the summary sits behind "Filters".
 */
export function AgentToolbar({
  query,
  onChange,
  counts,
  total,
  missingRules,
  networks,
  narrowed,
  onClear,
  view,
  onViewChange,
  summary,
}: Props) {
  const [open, setOpen] = useState(false);
  const applied = activeFilters(query);
  const folded = open ? "flex" : "hidden md:flex";

  return (
    <Toolbar>
      <div className="flex w-full flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
        <div className="flex gap-2 md:w-56">
          <SearchBox
            label="Search agents by name or ID"
            value={query.search}
            onChange={(search) => onChange({ search })}
            placeholder="Search name or ID"
            className="flex-1"
          />
          <Button
            variant="secondary"
            className="shrink-0 !border-brand-indigo/30 md:hidden"
            aria-expanded={open}
            aria-controls="agent-filters agent-view-controls"
            onClick={() => setOpen((value) => !value)}
          >
            Filters{applied > 0 ? ` (${applied})` : ""}
          </Button>
        </div>

        <div
          id="agent-filters"
          // The basis sends the chips to their own line rather than squeezing them beside the search box.
          className={`min-w-0 flex-wrap items-center gap-x-3 gap-y-2 md:flex-1 md:basis-[34rem] ${folded}`}
        >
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
          {missingRules > 0 || query.needsRules ? (
            <ToggleChip pressed={query.needsRules} onClick={() => onChange({ needsRules: !query.needsRules })}>
              Needs rules <span className="tabular-nums">{missingRules}</span>
            </ToggleChip>
          ) : null}
          {narrowed ? <ClearFilters onClick={onClear} /> : null}
        </div>
      </div>

      <div
        className={`w-full flex-col gap-3 md:flex md:flex-row md:flex-wrap md:items-center ${
          summary || open ? "flex" : "hidden"
        }`}
      >
        {summary}
        <div id="agent-view-controls" className={`flex-col gap-3 md:ml-auto md:flex-row md:items-center ${folded}`}>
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
              hideLabel
              value={query.sort}
              onChange={(sort) => onChange({ sort })}
              options={SORT_OPTIONS}
              className="md:w-56"
              align="right"
            />
          </div>

          <ViewSwitch label="Choose a view" options={VIEWS} value={view} onChange={onViewChange} />
        </div>
      </div>
    </Toolbar>
  );
}
