import { diffPolicyVersions } from "./diffPolicyVersions";
import type { PolicyVersion } from "./types";

/** What one version changed compared with the one before it. Words, not only arrows; display only. */
export function PolicyChanges({
  older,
  newer,
}: {
  older: PolicyVersion | undefined;
  newer: PolicyVersion;
}) {
  if (!older) {
    return <p className="text-xs text-brand-muted">First version.</p>;
  }
  const changes = diffPolicyVersions(older, newer);
  return (
    <div>
      <p className="text-xs font-semibold tracking-wide text-brand-muted uppercase">
        Changes from v{older.version}
      </p>
      {changes.length === 0 ? (
        <p className="mt-1 text-sm text-brand-muted">
          No rule changes in this version (note only).
        </p>
      ) : (
        <dl className="mt-1.5 divide-y divide-ink/10 rounded-lg border border-ink/10 bg-white">
          {changes.map((change) => (
            <div
              key={change.key}
              className="grid gap-0.5 px-3 py-2 text-sm sm:grid-cols-[9rem_1fr] sm:gap-3"
            >
              <dt className="text-brand-muted">{change.label}</dt>
              <dd className="min-w-0 break-words tabular-nums">
                {change.before}{" "}
                <span className="text-brand-muted">before,</span>{" "}
                <span className="font-semibold">{change.after}</span>{" "}
                <span className="text-brand-muted">now</span>
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
