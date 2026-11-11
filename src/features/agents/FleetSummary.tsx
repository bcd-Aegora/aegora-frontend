import { STATUS_LABEL } from "./statusStyles";
import type { AgentStatus } from "./types";

const ORDER: readonly AgentStatus[] = ["ACTIVE", "PAUSED", "REVOKED"];

/* One hue, three weights: solid indigo = can spend, periwinkle = on hold, faint = gone.
   The numbers and labels carry the meaning, so this never depends on colour alone. */
const TONE: Record<AgentStatus, string> = {
  ACTIVE: "bg-brand-indigo",
  PAUSED: "bg-brand-periwinkle",
  REVOKED: "bg-brand-indigo/15",
};

/**
 * Counts only, straight from the loaded list. No spend or risk figures: those belong to the
 * backend, and this panel must never imply numbers the page cannot prove.
 */
export function FleetSummary({ counts }: { counts: Record<AgentStatus, number> }) {
  const total = counts.ACTIVE + counts.PAUSED + counts.REVOKED;
  if (total === 0) return null;
  const active = counts.ACTIVE;

  return (
    <section
      aria-label="Agent fleet summary"
      className="glass-strong opal-edge grid gap-5 rounded-[1.5rem] p-5 sm:px-7 sm:py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-center lg:gap-12"
    >
      <div>
        <p className="text-[0.7rem] font-semibold tracking-[0.14em] text-brand-muted uppercase">
          Authority in force
        </p>
        <p className="mt-2 font-display text-2xl leading-[1.1] font-semibold tracking-tight text-balance text-ink sm:text-3xl">
          {active === 0 ? (
            "No agent can ask to pay."
          ) : (
            <>
              <span className="tabular-nums">{active}</span> of{" "}
              <span className="tabular-nums">{total}</span>{" "}
              {total === 1 ? "agent" : "agents"} can ask to pay.
            </>
          )}
        </p>
        <p className="mt-2 max-w-md text-xs leading-relaxed text-brand-muted sm:text-sm">
          Every request is still checked against policy before anything settles.
        </p>
      </div>

      <div className="min-w-0">
        <dl className="flex gap-8">
          {ORDER.map((s) => (
            <div key={s}>
              <dt className="flex items-center gap-2 text-xs text-brand-muted">
                <span aria-hidden="true" className={`h-2 w-2 rounded-full ${TONE[s]}`} />
                {STATUS_LABEL[s]}
              </dt>
              <dd className="mt-0.5 font-display text-2xl font-semibold text-ink tabular-nums">
                {counts[s]}
              </dd>
            </div>
          ))}
        </dl>
        <div
          role="img"
          aria-label={ORDER.map((s) => `${counts[s]} ${STATUS_LABEL[s].toLowerCase()}`).join(", ")}
          className="reveal-x mt-3 flex h-1.5 gap-0.5 overflow-hidden rounded-full"
        >
          {ORDER.filter((s) => counts[s] > 0).map((s) => (
            <span
              key={s}
              className={`h-full rounded-full ${TONE[s]}`}
              style={{ flexGrow: counts[s], flexBasis: 0 }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
