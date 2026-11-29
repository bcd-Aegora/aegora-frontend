import type { TimelineStep } from "@/components/ui/Timeline";
import type { ApiAuditTimeline } from "@/lib/api/types";
import { formatUtc } from "@/lib/format";

export type TimelineItem =
  | TimelineStep
  | {
      id: string;
      kind: string;
      at: string | null;
      label: string;
    };

/**
 * Maps the backend audit timeline (request → preflight → approval → payment → receipt)
 * into the console Timeline steps. Presentation only; the API owns the states.
 */
export function mapAuditTimeline(timeline: ApiAuditTimeline): TimelineItem[] {
  return timeline.steps.map((step) => ({
    id: step.id,
    title: step.title,
    state: step.state,
    detail: (
      <>
        {step.summary}
        {step.occurredAt ? (
          <>
            {" "}
            <span className="tabular-nums">{formatUtc(step.occurredAt)}</span>
          </>
        ) : null}
      </>
    ),
  }));
}
