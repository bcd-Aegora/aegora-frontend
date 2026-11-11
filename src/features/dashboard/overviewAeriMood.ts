import type { AeriMood } from "@/components/aeri/types";
import type { Decision } from "@/lib/domain/decision";

export type OverviewAeriInput = {
  pendingCount: number;
  /** Paused agents / degraded providers — not a payment decision, but needs attention. */
  otherAttentionCount: number;
  decisionCounts: Record<Decision, number>;
};

/**
 * AERI mood on Overview mirrors workspace status (same vocabulary as marketing):
 * calm = REVIEW / waiting, shut = BLOCK pressure, happy = clear ALLOW day, idle = quiet.
 * Text always leads; the mascot never replaces labels.
 */
export function overviewAeriMood({
  pendingCount,
  otherAttentionCount,
  decisionCounts,
}: OverviewAeriInput): AeriMood {
  if (pendingCount > 0) return "calm";

  const { ALLOW, REVIEW, BLOCK } = decisionCounts;
  const decided = ALLOW + REVIEW + BLOCK;

  if (BLOCK > 0 && BLOCK >= ALLOW && BLOCK >= REVIEW) return "shut";
  if (otherAttentionCount > 0) return "calm";
  if (decided === 0) return "idle";
  if (BLOCK > 0) return "shut";
  return "happy";
}
