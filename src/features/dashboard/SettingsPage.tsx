import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import type { Session } from "@/lib/auth/types";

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
      <Notice>
        This is a demo session. The role shown here only changes what the screen displays; the
        backend decides what you may actually do.
      </Notice>
    </section>
  );
}
