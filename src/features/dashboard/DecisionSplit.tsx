import type { Decision } from "@/lib/domain/decision";
import { DECISION_META } from "@/lib/domain/decision";

const BAR: Record<Decision, string> = { ALLOW: "bg-ok", REVIEW: "bg-warn", BLOCK: "bg-bad" };
const ORDER: readonly Decision[] = ["ALLOW", "REVIEW", "BLOCK"];

/**
 * One segmented bar for "how did today's requests end". Colors match AERI's three moods.
 * Counts are always printed, so color is never the only signal.
 */
export function DecisionSplit({ counts }: { counts: Record<Decision, number> }) {
  const total = ORDER.reduce((sum, d) => sum + counts[d], 0);
  const summary = ORDER.map((d) => `${counts[d]} ${DECISION_META[d].label.toLowerCase()}`).join(", ");

  return (
    <div>
      {total === 0 ? (
        <p className="rounded-lg bg-brand-ice/70 px-3 py-2 text-sm text-brand-muted">
          No requests yet today. Decisions will appear here as agents ask to pay.
        </p>
      ) : (
        <div
          role="img"
          aria-label={`Decisions today: ${summary}`}
          className="reveal-x flex h-3 gap-0.5 overflow-hidden rounded-full bg-brand-ice"
        >
          {ORDER.filter((d) => counts[d] > 0).map((d) => (
            <div
              key={d}
              className={`${BAR[d]} transition-[flex-grow] duration-500 first:rounded-l-full last:rounded-r-full`}
              style={{ flexGrow: counts[d], flexBasis: 0 }}
            />
          ))}
        </div>
      )}
      <ul className="mt-3 grid grid-cols-3 gap-2">
        {ORDER.map((d) => (
          <li key={d}>
            <p className="flex items-center gap-1.5 text-xs text-brand-muted">
              <span className={`h-2 w-2 rounded-full ${BAR[d]}`} aria-hidden="true" />
              {DECISION_META[d].label}
            </p>
            <p className="font-display text-2xl font-bold tabular-nums">{counts[d]}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
