export const PREFLIGHT_STEPS = ["Send a preflight", "Get the decision", "Settle the payment"] as const;

/** Zero-based current step for the progress bar. `PREFLIGHT_STEPS.length` means all are complete. */
export function preflightStep(
  result:
    | { status: "idle" | "sending" | "failed" }
    | { status: "done"; decision: string; settled: boolean },
): number {
  if (result.status === "sending") return 1;
  if (result.status !== "done") return 0;
  if (result.settled) return PREFLIGHT_STEPS.length;
  return result.decision === "ALLOW" ? 2 : 1;
}
