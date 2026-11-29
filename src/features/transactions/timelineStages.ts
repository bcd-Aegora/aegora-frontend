import type { TimelineItem } from "./mapAuditTimeline";

export type TimelineStage = "REQUESTED" | "REVIEWED" | "SETTLED" | "ANCHORED";

const STAGES: readonly TimelineStage[] = ["REQUESTED", "REVIEWED", "SETTLED", "ANCHORED"];

function toStage(item: TimelineItem): TimelineStage {
  const kind = ("kind" in item ? item.kind : item.id).toLowerCase();
  if (kind === "approval") return "REVIEWED";
  if (kind === "payment" || kind === "response") return "SETTLED";
  if (kind === "receipt" || kind === "anchor") return "ANCHORED";
  return "REQUESTED";
}

/** Groups display-only audit events without changing their backend-owned state or order. */
export function groupTimelineByStage(
  items: readonly TimelineItem[],
): { stage: TimelineStage; items: TimelineItem[] }[] {
  const buckets: Record<TimelineStage, TimelineItem[]> = {
    REQUESTED: [],
    REVIEWED: [],
    SETTLED: [],
    ANCHORED: [],
  };
  for (const item of items) buckets[toStage(item)].push(item);
  return STAGES.filter((stage) => buckets[stage].length > 0).map((stage) => ({
    stage,
    items: buckets[stage],
  }));
}
