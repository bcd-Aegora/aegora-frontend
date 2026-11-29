"use client";

import { FilterChips, FilterResultStrip, MenuSelect, SearchBox, SortIcon } from "@/components/ui";
import { SORT_OPTIONS, type ListingQuery, type RiskFilter } from "./approvalListing";
import { formatApprovalKeyboardHints } from "./keyboardHints";
import {
  applyApprovalPreset,
  APPROVAL_VIEW_PRESET_LABELS,
  type ApprovalViewPreset,
} from "./viewPresets";

type Props = {
  query: ListingQuery;
  onChange: (patch: Partial<ListingQuery>) => void;
  onReplace: (next: ListingQuery) => void;
  /** Counts across everything waiting, so each chip shows what it would reveal. */
  counts: { all: number; flagged: number; clear: number };
  shown: number;
  narrowed: boolean;
  onClear: () => void;
  canDecide: boolean;
  activePreset: ApprovalViewPreset | null;
  onPreset: (preset: ApprovalViewPreset | null) => void;
};

/** Search, risk filter and sort for the waiting queue. Controlled: the page owns the state. */
export function ApprovalToolbar({
  query,
  onChange,
  onReplace,
  counts,
  shown,
  narrowed,
  onClear,
  canDecide,
  activePreset,
  onPreset,
}: Props) {
  const hints = formatApprovalKeyboardHints(canDecide);
  const chips = [
    ...(query.search.trim() ? [{ id: "search", label: `Search: ${query.search.trim()}` }] : []),
    ...(query.risk !== "ALL" ? [{ id: "risk", label: query.risk === "FLAGGED" ? "Flagged" : "No flags" }] : []),
    ...(query.sort !== "DEFAULT"
      ? [{ id: "sort", label: SORT_OPTIONS.find((o) => o.value === query.sort)?.label ?? query.sort }]
      : []),
    ...(activePreset
      ? [{ id: "preset", label: APPROVAL_VIEW_PRESET_LABELS[activePreset] }]
      : []),
  ];

  return (
    <div className="glass space-y-3 rounded-[1.25rem] p-3">
      <div className="flex flex-wrap items-center gap-2">
        {(Object.keys(APPROVAL_VIEW_PRESET_LABELS) as ApprovalViewPreset[]).map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => {
              onReplace(applyApprovalPreset(preset));
              onPreset(preset);
            }}
            className={`inline-flex min-h-9 items-center rounded-full border px-3 text-sm font-semibold transition ${
              activePreset === preset
                ? "border-transparent bg-brand-indigo text-white"
                : "border-ink/10 bg-white text-brand-indigo hover:brightness-[1.02]"
            }`}
          >
            {APPROVAL_VIEW_PRESET_LABELS[preset]}
          </button>
        ))}
      </div>

      <SearchBox
        label="Search approvals by agent, provider, service or reference"
        value={query.search}
        onChange={(search) => {
          onChange({ search });
          onPreset(null);
        }}
        placeholder="Search agent, provider, reference"
      />

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <FilterChips<RiskFilter>
          label="Filter approvals by risk"
          value={query.risk}
          onChange={(risk) => {
            onChange({ risk });
            onPreset(null);
          }}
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
          onChange={(sort) => {
            onChange({ sort });
            onPreset(null);
          }}
          options={SORT_OPTIONS}
          align="right"
        />
      </div>

      <FilterResultStrip
        shown={shown}
        total={counts.all}
        chips={narrowed || activePreset ? chips : []}
        onClear={() => {
          onClear();
          onPreset(null);
        }}
      />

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
