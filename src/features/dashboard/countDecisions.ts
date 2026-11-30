import type { ApiDecisionCounts } from "@/lib/api/types";
import type { Decision } from "@/lib/domain/decision";

export type DecisionCounts = { ALLOW: number; REVIEW: number; BLOCK: number; total: number };

/** Counts decisions on sample rows (demo mode). Null decisions are omitted from A/R/B. */
export function countDecisions(rows: readonly { decision: Decision | null }[]): DecisionCounts {
  const counts: DecisionCounts = { ALLOW: 0, REVIEW: 0, BLOCK: 0, total: rows.length };
  for (const row of rows) {
    if (row.decision === "ALLOW" || row.decision === "REVIEW" || row.decision === "BLOCK") {
      counts[row.decision] += 1;
    }
  }
  return counts;
}

/** "3 allow · 1 review · 2 block". Wraps only between pairs, never inside one. */
export function formatDecisionMix(counts: DecisionCounts): string {
  return `${counts.ALLOW}\u00a0allow · ${counts.REVIEW}\u00a0review · ${counts.BLOCK}\u00a0block`;
}

/** The backend counts every request, so live mode shows its numbers as they are. */
export function fromApiDecisionCounts(counts: ApiDecisionCounts): DecisionCounts {
  return { ALLOW: counts.allow, REVIEW: counts.review, BLOCK: counts.block, total: counts.total };
}

/** The overview figure. `null` means the counts did not load, which must not read as zero. */
export function decisionFigure(counts: DecisionCounts | null): { label: string; value: string; detail?: string } {
  return counts
    ? { label: "Decisions today", value: String(counts.total), detail: formatDecisionMix(counts) }
    : { label: "Decisions today", value: "—" };
}
