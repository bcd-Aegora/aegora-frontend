import Link from "@/components/ui/HardLink";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Monogram } from "@/components/ui/Monogram";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DEMO_ROLE_PROFILES } from "@/lib/auth/demo";
import { permissionsFor, type WorkspacePermission } from "@/lib/auth/permissions";
import { PERMISSION_COPY, describeRole, ROLE_ORDER } from "@/lib/auth/roleCapabilities";
import type { Session, SessionRole } from "@/lib/auth/types";
import { ApproverPanel } from "@/features/settings/ApproverPanel";
import { MembersPanel } from "@/features/settings/MembersPanel";
import { WorkspaceActions } from "@/features/settings/WorkspaceActions";
import { CopyText } from "./CopyText";

const ABILITY_GROUPS: { label: string; test: (permission: WorkspacePermission) => boolean }[] = [
  { label: "Agents", test: (permission) => permission.startsWith("agents:") },
  {
    label: "Budgets",
    test: (permission) => permission.startsWith("policies:") || permission.startsWith("preflight:"),
  },
  {
    label: "Approvals and payments",
    test: (permission) =>
      permission.startsWith("approvals:") ||
      permission.startsWith("approvers:") ||
      permission.startsWith("payments:") ||
      permission.startsWith("incidents:"),
  },
  { label: "Providers", test: (permission) => permission.startsWith("providers:") },
  { label: "Members", test: (permission) => permission.startsWith("members:") },
];

function groupedAbilities(role: SessionRole) {
  const permissions = permissionsFor(role);
  const claimed = new Set<WorkspacePermission>();
  const groups = ABILITY_GROUPS.flatMap((group) => {
    const matched = permissions.filter((permission) => group.test(permission));
    for (const permission of matched) claimed.add(permission);
    const abilities = matched.map((permission) => PERMISSION_COPY[permission]);
    return abilities.length > 0 ? [{ label: group.label, abilities }] : [];
  });
  const rest = permissions
    .filter((permission) => !claimed.has(permission))
    .map((permission) => PERMISSION_COPY[permission]);
  if (rest.length > 0) groups.push({ label: "Other", abilities: rest });
  return groups;
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="mt-0.5 size-4 shrink-0 text-ok-ink"
      fill="none"
    >
      <path
        d="M3.5 8.2 6.4 11.1 12.5 4.9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AbilityGroups({ role }: { role: SessionRole }) {
  return (
    <div className="space-y-5">
      {groupedAbilities(role).map((group) => (
        <div key={group.label}>
          <h3 className="text-sm font-semibold text-brand-indigo">{group.label}</h3>
          <ul className="mt-2 grid gap-x-6 gap-y-2 sm:grid-cols-2">
            {group.abilities.map((ability) => (
              <li key={ability} className="flex items-start gap-2.5 text-sm leading-snug text-ink">
                <CheckIcon />
                <span>{ability}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

export function SettingsPage({ session }: { session: Session }) {
  const mine = describeRole(session.role);
  const others = ROLE_ORDER.filter((role) => role !== session.role).map((role) => describeRole(role));

  return (
    <section className="space-y-8">
      <PageHeader
        title="Settings"
        eyebrow={
          <StatusBadge tone="neutral">
            {session.kind === "demo" ? "Demo session" : "Organization session"}
          </StatusBadge>
        }
        description="Who is signed in, how the console looks, and what this role can do on screen."
        next={`You are signed in as ${mine.label}. The actions below are what this screen will offer.`}
      />

      <section aria-labelledby="appearance-title" className="glass rounded-2xl p-5 sm:p-6">
        <div className="max-w-[68ch]">
          <h2 id="appearance-title" className="font-display text-lg font-semibold tracking-tight text-balance">
            Appearance
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
            Light or dark for this browser. System follows your device setting. The same choice applies on
            sign-in.
          </p>
        </div>
        <div className="mt-4">
          <ThemeToggle variant="segmented" />
        </div>
      </section>

      <article className="glass rounded-2xl p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <Monogram name={session.workspaceName} size="lg" />
          <div className="min-w-0">
            <h2 className="font-display text-2xl font-bold tracking-tight text-balance break-words text-brand-indigo">
              {session.workspaceName}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-brand-muted">
              Signed in as <span className="font-medium break-all text-ink">{session.email}</span>
            </p>
          </div>
        </div>

        <dl className="mt-5 divide-y divide-ink/10 border-t border-ink/10">
          <div className="grid gap-1 py-3.5 sm:grid-cols-[11rem_1fr] sm:items-center sm:gap-4">
            <dt className="text-sm text-brand-muted">Role on this screen</dt>
            <dd className="text-sm font-semibold text-ink">{mine.label}</dd>
          </div>
          <div className="grid gap-1 py-1.5 sm:grid-cols-[11rem_1fr] sm:items-center sm:gap-4 sm:py-1">
            <dt className="text-sm text-brand-muted sm:py-2">Workspace ID</dt>
            <dd className="min-w-0">
              <CopyText value={session.workspaceId} name="Workspace ID" />
            </dd>
          </div>
        </dl>

        {session.kind === "oidc" ? (
          <>
            <p className="mt-4 text-sm text-brand-muted">
              Need a separate team or budget?{" "}
              <Link
                href="/workspaces/new"
                className="font-semibold text-brand-indigo underline decoration-brand-indigo/30 underline-offset-[3px] hover:decoration-brand-indigo"
              >
                Create another workspace →
              </Link>
            </p>
            {session.role === "owner" ? (
              <WorkspaceActions
                workspaceId={session.workspaceId}
                workspaceName={session.workspaceName}
              />
            ) : null}
          </>
        ) : null}
      </article>

      <section aria-labelledby="abilities-title" className="glass-thin rounded-2xl p-5 sm:p-6">
        <div className="max-w-[68ch]">
          <h2 id="abilities-title" className="font-display text-lg font-semibold tracking-tight text-balance">
            What {mine.label} can do
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
            The console offers these actions for this session. The backend still decides whether a request is allowed.
          </p>
        </div>
        <div className="mt-5">
          <AbilityGroups role={session.role} />
        </div>
      </section>

      <section aria-labelledby="other-roles-title" className="space-y-3">
        <div className="max-w-[68ch]">
          <h2 id="other-roles-title" className="font-display text-lg font-semibold tracking-tight text-balance">
            Other roles
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
            Open a role to compare its actions. To preview the console as that role, use Switch role in the header.
          </p>
        </div>
        <div className="glass-thin divide-y divide-ink/10 rounded-2xl">
          {others.map((role) => (
            <details key={role.role} name="workspace-roles" className="group">
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 px-4 py-3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#596fc2] sm:px-5 [&::-webkit-details-marker]:hidden">
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ink">{role.label}</span>
                  <span className="block text-sm text-brand-muted">{DEMO_ROLE_PROFILES[role.role].summary}</span>
                </span>
                <span className="ml-auto flex shrink-0 items-center gap-2 text-sm text-brand-muted">
                  <span className="tabular-nums">{role.abilities.length} actions</span>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 16 16"
                    className="size-4 motion-safe:transition-transform motion-safe:duration-200 group-open:rotate-180"
                    fill="none"
                  >
                    <path
                      d="M4 6.5 8 10.5 12 6.5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </summary>
              <div className="px-4 pt-1 pb-5 sm:px-5">
                <AbilityGroups role={role.role} />
              </div>
            </details>
          ))}
        </div>
      </section>

      <MembersPanel session={session} />

      <ApproverPanel session={session} />

      <Notice>
        Wallet private keys are never shown or stored in the browser. The role shown here only changes what the
        screen displays; the backend decides what you may actually do.
      </Notice>
    </section>
  );
}
