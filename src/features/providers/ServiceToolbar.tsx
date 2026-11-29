"use client";

import {
  Button,
  CategoryIcon,
  ClearFilters,
  FilterChips,
  MenuSelect,
  SearchBox,
  SortIcon,
  ToggleChip,
  Toolbar,
} from "@/components/ui";
import {
  applyCatalogPreset,
  CATALOG_VIEW_PRESET_LABELS,
  matchesCatalogPreset,
  type CatalogViewPreset,
} from "./catalogPresets";
import { ALL_CATEGORIES, SORT_OPTIONS, type AllowedFilter, type ListingQuery } from "./serviceListing";

const PRESETS: CatalogViewPreset[] = ["NEEDS_ATTENTION", "PAUSED", "UNCOVERED"];

type Props = {
  query: ListingQuery;
  onChange: (patch: Partial<ListingQuery>) => void;
  categories: readonly string[];
  /** Counts across ALL services, so each chip shows what it would reveal. */
  counts: Record<AllowedFilter, number>;
  attentionCount: number;
  uncoveredCount: number;
  narrowed: boolean;
  onClear: () => void;
};

const ALLOWED_LABEL: Record<AllowedFilter, string> = {
  ALL: "All",
  ALLOWED: "Active",
  NOT_ALLOWED: "Paused",
};

/** Search, filters, category and sort for the catalog. Controlled: the page owns the state. */
export function ServiceToolbar({
  query,
  onChange,
  categories,
  counts,
  attentionCount,
  uncoveredCount,
  narrowed,
  onClear,
}: Props) {
  return (
    <Toolbar>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Catalog presets">
        {PRESETS.map((preset) => (
          <Button
            key={preset}
            variant="secondary"
            aria-pressed={matchesCatalogPreset(preset, query)}
            className={matchesCatalogPreset(preset, query) ? "ring-2 ring-brand-indigo/30" : undefined}
            onClick={() => onChange(applyCatalogPreset(preset))}
          >
            {CATALOG_VIEW_PRESET_LABELS[preset]}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <FilterChips
          label="Filter services by Active or Paused status"
          value={query.allowed}
          onChange={(allowed) => onChange({ allowed })}
          options={(Object.keys(ALLOWED_LABEL) as AllowedFilter[]).map((key) => ({
            value: key,
            label: ALLOWED_LABEL[key],
            count: counts[key],
          }))}
        />
        <ToggleChip pressed={query.attention} onClick={() => onChange({ attention: !query.attention })}>
          Needs attention ({attentionCount})
        </ToggleChip>
        <ToggleChip pressed={query.uncovered} onClick={() => onChange({ uncovered: !query.uncovered })}>
          Uncovered ({uncoveredCount})
        </ToggleChip>
        {narrowed ? <ClearFilters onClick={onClear} /> : null}
      </div>

      <div className="flex w-full flex-col gap-3 md:w-auto md:flex-row md:items-center">
        <SearchBox
          label="Search services by name, provider, category or endpoint"
          value={query.search}
          onChange={(search) => onChange({ search })}
          placeholder="Search services"
          className="md:w-60"
        />
        <div className={`grid gap-3 md:flex ${categories.length > 1 ? "grid-cols-2" : ""}`}>
          {categories.length > 1 ? (
            <MenuSelect
              label="Category"
              icon={<CategoryIcon />}
              value={query.category}
              onChange={(category) => onChange({ category })}
              options={[{ value: ALL_CATEGORIES, label: "All" }, ...categories.map((c) => ({ value: c, label: c }))]}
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