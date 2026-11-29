"use client";

import { FilterChips, MenuSelect, SearchBox, SortIcon } from "@/components/ui";
import { SORT_OPTIONS, type ListingQuery, type RiskFilter } from "./approvalListing";
import { formatApprovalKeyboardHints } from "./keyboardHints";

type Props = {
  query: ListingQuery;
  onChange: (patch: Partial<ListingQuery>) => void;
  /** Counts across everything waiting, so each chip shows what it would reveal. */
  counts: { all: number; flagged: number; clear: number };
  narrowed: boolean;
  onClear: () => void;
  canDecide: boolean;
};

/** Search, risk filter and sort for the waiting queue. Controlled: the page owns the state. */
export function ApprovalToolbar({ query, onChange, counts, narrowed, onClear, canDecide }: Props) {
  const hints = formatApprovalKeyboardHints(canDecide);

  return (
    <div className="glass space-y-3 rounded-[1.25rem] p-3">
      <SearchBox
        label="Search approvals by agent, provider, service or reference"
        value={query.search}
        onChange={(search) => onChange({ search })}
        placeholder="Search agent, provider, reference"
      />

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <FilterChips<RiskFilter>
          label="Filter approvals by risk"
          value={query.risk}
          onChange={(risk) => onChange({ risk })}
          options={[
            { value: "ALL", label: "All", count: counts.all },
            { value: "FLAGGED", label: "Flagged", count: counts.flagged },
            { value: "CLEAR", label: "No flags", count: counts.clear },
          ]}
        />
        <MenuSelect
          label="Sort"
          icon={<SortIcon />}
          hideLabel
          value={query.sort}
          onChange={(sort) => onChange({ sort })}
          options={SORT_OPTIONS}
          align="right"
        />
      </div>

      {narrowed ? (
        <button
          type="button"
          onClick={onClear}
          className="text-sm font-semibold text-brand-indigo underline-offset-4 hover:underline"
        >
          Clear search and filters
        </button>
      ) : null}

      <p
        className="hidden flex-wrap items-center gap-x-3 gap-y-1 border-t border-ink/5 pt-3 text-xs text-brand-muted sm:flex"
        aria-label={`Keyboard shortcuts: ${hints.join(", ")}`}
      >
        {hints.map((hint) => {
          const [key, label] = hint.split(": ");
          return (
            <span key={hint} className="inline-flex items-center gap-1.5">
              <kbd className="kbd" aria-hidden="true">{key}</kbd>
              <span>{label}</span>
            </span>
          );
        })}
      </p>
    </div>
  );
}
