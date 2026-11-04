import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import type { Session } from "@/lib/auth/types";

const ROLES: readonly [string, string][] = [
  ["Workspace owner", "Creates agents, sets budgets and policies, approves high-risk requests, pauses or revokes agents."],
  ["Developer", "Connects an agent through the SDK and reads decision and error codes."],
  ["Security reviewer", "Investigates unusual spend, policy versions, risk events and transaction evidence."],
  ["Service provider", "Registers services and payment destinations, and sees verified usage."],
];

export function SettingsPage({ session }: { session: Session }) {
  const rows: [string, string][] = [
    ["Workspace", session.workspaceName],
    ["Workspace ID", session.workspaceId],
    ["Signed in as", session.email],
    ["Role", session.role],
  ];
  return (
    <section className="space-y-6">
      <PageHeader
        title="Settings"
        description="Your workspace and session. Editing arrives with the API."
      />
      <dl className="divide-y divide-brand-indigo/10 rounded-xl border border-brand-indigo/10 bg-white">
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
            <li key={role} className="rounded-xl border border-brand-indigo/10 bg-white p-4">
              <p className="text-sm font-semibold">{role}</p>
              <p className="mt-1 text-sm text-brand-muted">{can}</p>
            </li>
          ))}
        </ul>
      </div>
      <Notice>
        Wallet private keys are never shown or stored in the browser. This is a demo session. The role shown here only changes what the screen displays; the
        backend decides what you may actually do.
      </Notice>
    </section>
  );
}
