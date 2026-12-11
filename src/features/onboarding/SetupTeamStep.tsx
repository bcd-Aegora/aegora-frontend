"use client";

import { useMemo, useRef, useState, useTransition, type FormEvent } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { ApiClient, ApiClientError } from "@/lib/api/client";
import type { ApiInviteEmailOutcome } from "@/lib/api/types";
import { inviteEmailNotice, inviteMessage } from "@/features/settings/inviteMessage";
import { Check, CodeXml, Eye, Landmark, Users, type LucideIcon } from "lucide-react";
import { SetupFrame } from "./SetupFrame";
import { SetupHeroMark } from "./setupVisuals";
import { ArrowRightIcon, CheckIcon, CopyIcon, SpinnerIcon } from "./setupIcons";
import {
  checkSetupInviteEmail,
  DEFAULT_SETUP_INVITE_ROLE,
  SETUP_INVITE_ROLES,
  setupRoleLabel,
  setupRoleSummary,
  type SetupInviteRole,
} from "./teamInvites";
import { WorkspacePreview, type PreviewMember } from "./WorkspacePreview";

type Props = {
  email: string;
  workspaceId: string;
  workspaceName: string;
};

type Added = PreviewMember & { inviteEmail?: ApiInviteEmailOutcome };

const ROLE_ICON: Record<SetupInviteRole, LucideIcon> = {
  ADMIN: Landmark,
  DEVELOPER: CodeXml,
  REVIEWER: Eye,
};

const ROLE_OPTIONS = SETUP_INVITE_ROLES.map((value) => ({
  value,
  label: setupRoleLabel(value),
  description: setupRoleSummary(value),
  icon: ROLE_ICON[value],
}));

/**
 * Setup step 2: the workspace exists and the user owns it. Optionally invite teammates through
 * the same members API as Settings → Members (the API enforces that only owners can add people),
 * then continue to Overview, where the console guide opens.
 */
export function SetupTeamStep({ email, workspaceId, workspaceName }: Props) {
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const inputRef = useRef<HTMLInputElement>(null);

  const [draft, setDraft] = useState("");
  const [role, setRole] = useState<SetupInviteRole>(DEFAULT_SETUP_INVITE_ROLE);
  const [added, setAdded] = useState<Added[]>([]);
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, startTransition] = useTransition();

  const last = added.at(-1) ?? null;
  const lastNotice = last && !last.active ? inviteEmailNotice(last.inviteEmail, last.email) : null;

  function handleAdd(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const check = checkSetupInviteEmail(
      draft,
      email,
      added.map((person) => person.email),
    );
    if (!check.ok) {
      setFieldError(check.message);
      inputRef.current?.focus();
      return;
    }

    setFieldError(null);
    setCopied(false);
    startTransition(async () => {
      try {
        const member = await api.addMember({ email: check.value, role });
        setAdded((list) => [
          ...list,
          {
            email: member.email ?? check.value,
            role,
            active: member.status === "active",
            inviteEmail: member.inviteEmail,
          },
        ]);
        setDraft("");
      } catch (error) {
        setFieldError(
          error instanceof ApiClientError ? error.message : "Could not add that person. Try again in a moment.",
        );
      }
      inputRef.current?.focus();
    });
  }

  async function handleCopyInvite() {
    if (!last) return;
    const text = inviteMessage({
      workspaceName,
      email: last.email,
      roleLabel: setupRoleLabel(last.role),
      signInUrl: `${window.location.origin}/login`,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <SetupFrame
      email={email}
      roleLine="Owner"
      workspaceName={workspaceName}
      step={2}
      aside={<WorkspacePreview workspaceName={workspaceName} ownerEmail={email} members={added} step={2} />}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t border-ink/10 pt-6">
          <p className="text-sm leading-relaxed text-brand-muted">You can manage people later in Settings.</p>
          {added.length > 0 ? (
            <ButtonLink href="/overview" className="group min-h-12 w-full gap-2 sm:w-auto">
              Continue to console
              <ArrowRightIcon />
            </ButtonLink>
          ) : (
            <ButtonLink href="/overview" variant="secondary" className="group min-h-12 w-full gap-2 sm:w-auto">
              Skip for now
              <ArrowRightIcon />
            </ButtonLink>
          )}
        </div>
      }
    >
      <header>
        <SetupHeroMark icon={Users} />
        <h1 className="font-display text-[1.95rem] font-semibold leading-[1.05] tracking-[-0.025em] text-ink sm:text-[2.5rem]">
          Invite your team
        </h1>
        <p className="mt-3 max-w-[46ch] text-pretty text-[0.95rem] leading-relaxed text-brand-muted">
          <strong className="font-semibold text-ink">{workspaceName}</strong> is ready. Add the people who will build
          agents, set spending rules or approve payments. You can also do this later.
        </p>
      </header>

      <form noValidate onSubmit={handleAdd} className="mt-9" aria-busy={pending || undefined}>
        <Field
          ref={inputRef}
          appearance="outlined"
          label="Work email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="off"
          autoFocus
          placeholder="name@company.com"
          value={draft}
          error={fieldError}
          onChange={(event) => {
            setDraft(event.target.value);
            if (fieldError) setFieldError(null);
          }}
          readOnly={pending}
        />

        <fieldset className="mt-5" disabled={pending}>
          <legend className="text-sm font-semibold text-ink">What can they do?</legend>
          <div className="mt-2 grid gap-2 sm:grid-cols-3">
            {ROLE_OPTIONS.map((option) => {
              const selected = option.value === role;
              const Icon = option.icon;
              return (
                <label
                  key={option.value}
                  className={`relative flex cursor-pointer items-start gap-3 rounded-xl p-3 ring-1 transition-[box-shadow,background-color] duration-150 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-indigo/50 sm:flex-col sm:gap-2 ${
                    selected
                      ? "bg-surface ring-brand-indigo/45 shadow-[0_6px_18px_-10px_var(--brand-indigo)]"
                      : "bg-surface/60 ring-ink/10 hover:bg-surface hover:ring-ink/20"
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={option.value}
                    checked={selected}
                    onChange={() => setRole(option.value)}
                    className="sr-only"
                  />
                  {selected ? (
                    <span
                      aria-hidden="true"
                      className="absolute top-2.5 right-2.5 grid h-5 w-5 place-items-center rounded-full bg-brand-fill text-brand-on-fill"
                    >
                      <Check size={12} strokeWidth={3} />
                    </span>
                  ) : null}
                  <span
                    aria-hidden="true"
                    className={`grid h-9 w-9 shrink-0 place-items-center rounded-[10px] transition-colors duration-150 ${
                      selected ? "bg-brand-fill text-brand-on-fill" : "bg-brand-lilac-soft text-brand-indigo"
                    }`}
                  >
                    <Icon size={17} strokeWidth={1.9} />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold text-ink">{option.label}</span>
                    <span className="block text-xs leading-snug text-brand-muted">{option.description}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-4">
          <Button
            type="submit"
            variant={added.length > 0 ? "secondary" : "primary"}
            disabled={pending}
            aria-busy={pending || undefined}
            className="min-h-11 w-full sm:w-auto"
          >
            {pending ? (
              <>
                <SpinnerIcon />
                Adding…
              </>
            ) : (
              "Add to workspace"
            )}
          </Button>
        </div>
      </form>

      {lastNotice && last ? (
        <Notice tone={lastNotice.tone} className="mt-6 !shadow-none">
          <p className="font-semibold">{lastNotice.title}</p>
          <p className="mt-1">{lastNotice.body}</p>
          <button
            type="button"
            onClick={handleCopyInvite}
            className="mt-2.5 inline-flex min-h-9 cursor-pointer items-center gap-1.5 font-semibold underline underline-offset-[3px] focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,currentColor_35%,transparent)]"
          >
            {copied ? <CheckIcon /> : <CopyIcon />}
            {copied ? "Invite message copied" : "Copy invite message"}
          </button>
        </Notice>
      ) : null}
    </SetupFrame>
  );
}
