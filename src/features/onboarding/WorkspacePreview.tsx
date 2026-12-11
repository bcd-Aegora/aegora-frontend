import { Bot, Building2, CircleCheck, ShieldCheck, UserPlus } from "lucide-react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { ApiWorkspaceRole } from "@/lib/api/types";
import { displayNameFromEmail, initialsFromEmail } from "@/lib/auth/role-theme";
import { setupRoleLabel } from "./teamInvites";

export type PreviewMember = {
  email: string;
  role: ApiWorkspaceRole;
  /** False while the invitee has not signed in yet. */
  active: boolean;
};

type Props = {
  workspaceName: string;
  ownerEmail: string;
  members: readonly PreviewMember[];
  step: 1 | 2;
};

const INSIDE = [
  { label: "Agents", icon: Bot },
  { label: "Rules", icon: ShieldCheck },
  { label: "Approvals", icon: CircleCheck },
] as const;

/**
 * A small, honest render of the workspace being made: its name as the console will show it,
 * and the people in it. It fills in as the owner types and invites.
 */
export function WorkspacePreview({ workspaceName, ownerEmail, members, step }: Props) {
  const name = workspaceName.trim();
  const mark = name ? name[0]!.toUpperCase() : "";

  return (
    <figure className="lg:sticky lg:top-[calc(var(--console-chrome-h)+2.5rem)]">
      <div className="overflow-hidden rounded-[20px] bg-[var(--surface)] shadow-[0_1px_2px_#192b7814,0_18px_44px_-18px_#2a3a9a40] ring-1 ring-ink/[0.06]">
        <div className="flex items-center gap-3 border-b border-ink/[0.07] px-5 py-4">
          <span
            aria-hidden="true"
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl font-display text-base font-semibold transition-colors duration-200 ${
              mark
                ? "bg-[var(--brand-fill)] text-[var(--brand-on-fill)]"
                : "bg-brand-lilac-soft text-brand-indigo/70"
            }`}
          >
            {mark || <Building2 size={18} strokeWidth={1.9} />}
          </span>
          <div className="min-w-0 flex-1">
            <p
              className={`truncate font-display text-[1.05rem] font-semibold leading-tight tracking-tight ${
                name ? "text-ink" : "text-brand-muted/70"
              }`}
            >
              {name || "Your workspace"}
            </p>
            <p className="mt-0.5 text-xs text-brand-muted">
              {1 + members.length} {members.length === 0 ? "person" : "people"} · Base Sepolia
            </p>
          </div>
        </div>

        <ul className="grid grid-cols-3 gap-2 border-b border-ink/[0.07] px-5 py-3.5" aria-label="What this workspace holds">
          {INSIDE.map(({ label, icon: Icon }) => (
            <li
              key={label}
              className="flex flex-col items-center gap-1.5 rounded-xl bg-ink/[0.025] px-2 py-2.5 text-center text-[0.7rem] font-semibold text-brand-muted"
            >
              <Icon size={16} strokeWidth={1.9} aria-hidden="true" className="text-brand-indigo" />
              {label}
            </li>
          ))}
        </ul>

        <ul className="divide-y divide-ink/[0.06] px-5" aria-label="People in this workspace">
          <PersonRow email={ownerEmail} detail="You" role="Owner" />
          {members.map((member) => (
            <li
              key={member.email}
              className="transition-[opacity,translate] duration-300 ease-out starting:translate-y-1 starting:opacity-0 motion-reduce:transition-none"
            >
              <PersonBody
                email={member.email}
                detail={setupRoleLabel(member.role)}
                trailing={
                  member.active ? (
                    <StatusBadge tone="success">Joined</StatusBadge>
                  ) : (
                    <StatusBadge tone="neutral">Invited</StatusBadge>
                  )
                }
              />
            </li>
          ))}
        </ul>

        {members.length === 0 ? (
          <div className="px-5 pb-5">
            <div className="flex items-center gap-3 rounded-xl border border-dashed border-ink/15 px-4 py-3">
              <span
                aria-hidden="true"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-dashed border-brand-indigo/30 bg-brand-lilac-soft/60 text-brand-indigo"
              >
                <UserPlus size={15} strokeWidth={2} />
              </span>
              <p className="text-sm leading-relaxed text-brand-muted">
                {step === 1
                  ? "Next you can invite the people who build agents, set rules or approve payments."
                  : "People you invite show up here."}
              </p>
            </div>
          </div>
        ) : (
          <div className="h-2" aria-hidden="true" />
        )}
      </div>
      <figcaption className="mt-3 px-1 text-xs text-brand-muted">
        Preview of your workspace. Invited people join when they sign in with that exact email.
      </figcaption>
    </figure>
  );
}

function PersonRow({ email, detail, role }: { email: string; detail: string; role: string }) {
  return (
    <li>
      <PersonBody email={email} detail={detail} trailing={<span className="text-xs font-semibold text-brand-indigo">{role}</span>} />
    </li>
  );
}

function PersonBody({ email, detail, trailing }: { email: string; detail: string; trailing: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-3">
      <span className="console-user-avatar !h-8 !w-8 !text-[0.68rem]" aria-hidden="true">
        {initialsFromEmail(email)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-ink" title={email}>
          {displayNameFromEmail(email)}
        </p>
        <p className="truncate text-xs text-brand-muted" title={email}>
          {detail} · {email}
        </p>
      </div>
      <span className="shrink-0">{trailing}</span>
    </div>
  );
}
