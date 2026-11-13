import { EmptyState, Notice, SectionHeading, StatusBadge } from "@/components/ui";
import { formatUtc, shortHash } from "@/lib/format";
import type { PolicyChanges } from "./policyChanges";

export function PolicyChangesSection({
  changes,
  loading,
  demo,
  unavailable = false,
}: {
  changes: PolicyChanges;
  loading: boolean;
  demo: boolean;
  unavailable?: boolean;
}) {
  return (
    <section aria-label="Policy changes" className="space-y-4">
      <SectionHeading
        title="Policy changes"
        hint="Each published policy version: who published it, when, and its hash."
      />
      {changes.failedAgentNames.length > 0 ? (
        <Notice tone="warning">
          Policy history could not be loaded for {changes.failedAgentNames.join(", ")}.
        </Notice>
      ) : null}
      {demo ? (
        <EmptyState title="Policy history needs the live API" description="Demo mode has no recorded policy versions." />
      ) : loading ? (
        <EmptyState title="Loading policy history…" description="Fetching policies for each agent." />
      ) : unavailable && changes.rows.length === 0 ? (
        <EmptyState title="Unavailable" description="This could not be loaded. Use Retry above." />
      ) : changes.rows.length === 0 && changes.failedAgentNames.length === 0 ? (
        <EmptyState title="No policy versions yet" description="Publish a policy for an agent to see it here." />
      ) : (
        <ul className="divide-y divide-ink/5 rounded-xl border border-ink/10 bg-white">
          {changes.rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-sm">
              <span className="font-semibold">
                {row.agentName} · v{row.version}
              </span>
              <StatusBadge tone={row.status === "ACTIVE" ? "success" : "neutral"}>
                {row.status === "ACTIVE" ? "Active" : "Superseded"}
              </StatusBadge>
              <span className="text-brand-muted">
                {formatUtc(row.publishedAt)} by {row.publishedBy}
              </span>
              <code className="font-mono text-xs text-brand-indigo">{shortHash(row.policyHash)}</code>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-brand-muted">A summary of what was published. The backend decides which policy applies.</p>
    </section>
  );
}
