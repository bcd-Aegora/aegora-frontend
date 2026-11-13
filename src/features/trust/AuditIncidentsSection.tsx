import { EmptyState, Notice, SectionHeading, StatusBadge } from "@/components/ui";
import { formatUtc } from "@/lib/format";
import type { AuditIncidentRow } from "./auditIncidents";

export function AuditIncidents({
  rows,
  loadStatus,
}: {
  rows: readonly AuditIncidentRow[];
  loadStatus: "idle" | "loading" | "ready" | "failed";
}) {
  const pending = loadStatus === "loading" || loadStatus === "idle";
  return (
    <section aria-label="Incidents" className="space-y-4">
      <SectionHeading
        title="Incidents"
        hint="Emergency stops and agent freezes that are in effect now, with who opened them and why."
      />
      {loadStatus === "failed" ? (
        <Notice tone="warning">Could not check for active incidents. Try again from the header bar.</Notice>
      ) : null}
      {rows.length === 0 && pending ? (
        <EmptyState title="Checking incidents…" description="Loading the current state." />
      ) : rows.length === 0 && loadStatus === "ready" ? (
        <EmptyState title="No active incidents" description="Payments are not stopped and no agent is frozen." />
      ) : (
        <ul className="space-y-3">
          {rows.map((row) => (
            <li key={row.id} className="rounded-xl bg-bad-soft px-4 py-3 text-sm text-bad-ink">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                <StatusBadge tone="danger">Active</StatusBadge>
                {row.scope}
              </p>
              <p className="mt-1 leading-relaxed">{row.summary}</p>
              <p className="mt-1 text-xs">
                Opened {formatUtc(row.openedAt)} by {row.openedBy}
              </p>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-brand-muted">
        Cleared incidents are not listed: the API returns only active ones.
      </p>
    </section>
  );
}
