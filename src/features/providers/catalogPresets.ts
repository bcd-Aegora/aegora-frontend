import type { ListingQuery } from "./serviceListing";

export type CatalogViewPreset = "NEEDS_ATTENTION" | "PAUSED" | "UNCOVERED";

export const CATALOG_VIEW_PRESET_LABELS: Record<CatalogViewPreset, string> = {
  NEEDS_ATTENTION: "Needs attention",
  PAUSED: "Paused",
  UNCOVERED: "Uncovered",
};

export function applyCatalogPreset(preset: CatalogViewPreset): Partial<ListingQuery> {
  if (preset === "NEEDS_ATTENTION") {
    return { attention: true, allowed: "ALL", uncovered: false };
  }
  if (preset === "PAUSED") {
    return { attention: false, allowed: "NOT_ALLOWED", uncovered: false };
  }
  return { attention: false, allowed: "ALL", uncovered: true };
}