import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { GLOSSARY } from "@/lib/domain/glossary";
import type { Session } from "@/lib/auth/types";

const ROLES: readonly [string, string][] = [
  ["Workspace owner", "Creates agents, sets budgets and policies, approves high-risk requests, pauses or revokes agents."],
  ["Developer", "Connects an agent through the SDK and reads decision and error codes."],
  ["Security reviewer", "Investigates unusual spend, policy versions, risk events and transaction evidence."],
  ["Service provider", "Registers services and payment destinations, and sees verified usage."],
];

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
      <PageHeader
        title="Settings"
        description="Your workspace and session. Editing arrives with the API."
        next="Read the glossary below if any word in the console is unfamiliar."
      />
      <Card tone="featured" className="flex flex-wrap items-center gap-4 sm:!p-6">
        <span
          aria-hidden="true"
          className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[linear-gradient(145deg,#8b8ff0_0%,#192b78_100%)] font-display text-2xl font-bold text-white shadow-[inset_0_1px_0_#ffffff55,0_10px_24px_-10px_#192b78aa]"
        >
          {initials}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-wide text-brand-muted uppercase">Workspace</p>
          <h2 className="font-display text-2xl font-bold tracking-tight break-words text-brand-indigo">
            {session.workspaceName}
          </h2>
          <p className="mt-0.5 text-sm break-words text-brand-muted">{session.email}</p>
        </div>
        <StatusBadge tone="neutral">Demo session</StatusBadge>
      </Card>
      <dl className="glass divide-y divide-brand-indigo/10 rounded-3xl">
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-0.5 px-4 py-3 sm:grid-cols-[11rem_1fr] sm:gap-4">
            <dt className="text-sm text-brand-muted">{label}</dt>
            <dd className="min-w-0 text-sm font-semibold break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold tracking-tight">Who can do what</h2>
        <ul className="grid gap-2.5 sm:grid-cols-2">
          {ROLES.map(([role, can]) => (
            <li key={role} className={`rounded-3xl p-4 ${role === "Workspace owner" ? "glass-strong opal-edge" : "glass"}`}>
              <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                {role}
                {role === "Workspace owner" ? <StatusBadge tone="success">Your demo role</StatusBadge> : null}
              </p>
              <p className="mt-1 text-sm text-brand-muted">{can}</p>
            </li>
          ))}
        </ul>
      </div>
      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold tracking-tight">Plain-language glossary</h2>
        <dl className="glass divide-y divide-brand-indigo/10 rounded-3xl">
          {Object.values(GLOSSARY).map((entry) => (
            <div key={entry.term} className="grid gap-0.5 px-4 py-3 sm:grid-cols-[11rem_1fr] sm:gap-4">
              <dt className="text-sm font-semibold">{entry.term}</dt>
              <dd className="text-sm text-brand-muted">{entry.meaning}</dd>
            </div>
          ))}
        </dl>
      </div>
      <Notice>
        Wallet private keys are never shown or stored in the browser. This is a demo session. The role shown here only changes what the screen displays; the
        backend decides what you may actually do.
      </Notice>
    </section>
  );
}
