import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { describeRole, ROLE_ORDER } from "@/lib/auth/roleCapabilities";
import type { Session } from "@/lib/auth/types";

const PANEL = "rounded-xl border border-ink/10 bg-white";

export function SettingsPage({ session }: { session: Session }) {
  const rows: [string, string][] = [
    ["Workspace ID", session.workspaceId],
    ["Signed in as", session.email],
    ["Role", session.role],
  ];
  const initials =
    session.workspaceName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase())
      .join("") || "A";
  return (
    <section className="space-y-6">
      <PageHeader title="Settings" description="Your workspace, your session and who can do what." />

      <div className={`${PANEL} flex flex-wrap items-center gap-4 p-5 sm:p-6`}>
        <span
          aria-hidden="true"
          className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-brand-indigo font-display text-xl font-bold text-white"
        >
          {initials}
        </span>
        <div className="min-w-[11rem] flex-1">
          <p className="text-xs font-semibold tracking-wide text-brand-muted uppercase">Workspace</p>
          <h2 className="font-display text-2xl font-bold tracking-tight break-words text-brand-indigo">
            {session.workspaceName}
          </h2>
          <p className="mt-0.5 text-sm break-words text-brand-muted">{session.email}</p>
        </div>
        <StatusBadge tone="neutral">Demo session</StatusBadge>
      </div>

      <dl className={`${PANEL} divide-y divide-ink/10`}>
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-0.5 px-4 py-3 sm:grid-cols-[11rem_1fr] sm:gap-4">
            <dt className="text-sm text-brand-muted">{label}</dt>
            <dd className="min-w-0 text-sm font-semibold break-words">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold tracking-tight">Who can do what</h2>
        <p className="text-sm text-brand-muted">
          Read from the same permission list the console uses. The backend makes the final decision.
        </p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {ROLE_ORDER.map((role) => {
            const described = describeRole(role);
            const mine = role === session.role;
            return (
              <li key={role} className={`${PANEL} p-4 ${mine ? "ring-1 ring-brand-indigo/40" : ""}`}>
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                  {described.label}
                  {mine ? <StatusBadge tone="success">Your role</StatusBadge> : null}
                </p>
                <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-brand-muted">
                  {described.abilities.map((ability) => (
                    <li key={ability}>{ability}</li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </div>

      <section aria-labelledby="members-title" className={`${PANEL} space-y-2 p-5`}>
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="members-title" className="font-display text-lg font-semibold tracking-tight">
            Members and invites
          </h2>
          <StatusBadge tone="neutral">Not available yet</StatusBadge>
        </div>
        <p className="text-sm text-brand-muted">
          Adding people and changing their roles needs backend support that does not exist yet, so there are no
          controls here. Until then, roles come from the session you signed in with.
        </p>
      </section>

      <Notice>
        Wallet private keys are never shown or stored in the browser. This is a demo session. The role shown here
        only changes what the screen displays; the backend decides what you may actually do.
      </Notice>
    </section>
  );
}
