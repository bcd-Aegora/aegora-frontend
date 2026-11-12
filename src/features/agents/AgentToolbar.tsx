"use client";

import { ClearFilters, FilterChips, MenuSelect, NetworkIcon, SearchBox, SortIcon, Toolbar } from "@/components/ui";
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

/** Search, sort and filters for the agent list. Controlled: the page owns the state. */
export function AgentToolbar({ query, onChange, counts, total, networks, narrowed, onClear }: Props) {
  return (
    <Toolbar>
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
        {narrowed ? <ClearFilters onClick={onClear} /> : null}
      </div>

      <div className="flex w-full flex-col gap-3 md:w-auto md:flex-row md:items-center">
        <SearchBox
          label="Search agents by name or ID"
          value={query.search}
          onChange={(search) => onChange({ search })}
          placeholder="Search name or ID"
          className="md:w-56"
        />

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
      </div>
    </Toolbar>
  );
}
