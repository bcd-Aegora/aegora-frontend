"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { createWorkspaceAction } from "@/lib/auth/create-workspace-action";
import { SIGN_OUT_PATH } from "@/lib/auth/sign-out";
import { initialsFromEmail } from "@/lib/auth/role-theme";
import { SetupFrame } from "@/features/onboarding/SetupFrame";
import { WorkspacePreview } from "@/features/onboarding/WorkspacePreview";
import { ArrowRightIcon, CheckIcon, CopyIcon, SpinnerIcon } from "@/features/onboarding/setupIcons";
import {
  isInviteArrival,
  suggestWorkspaceNameFromEmail,
  validateWorkspaceName,
  WORKSPACE_NAME_MAX_LENGTH,
} from "./workspaceNameSuggestion";

type Props = {
  email: string;
  /** False when the access token has no `email` claim, so email invites cannot match. */
  emailClaim: boolean;
};

const TEXT_LINK =
  "cursor-pointer font-semibold text-brand-indigo underline decoration-brand-indigo/30 underline-offset-[3px] transition-colors duration-150 hover:decoration-brand-indigo focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--brand-indigo)_35%,transparent)] disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Setup step 1: signed in, no memberships. Name the workspace, then step 2 (/welcome)
 * offers inviting the team. Arriving from an invite link switches to Invite-first mode.
 */
export function NoWorkspaceEmpty({ email, emailClaim }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteArrival = isInviteArrival(searchParams.get("invited"));

  const inputRef = useRef<HTMLInputElement>(null);
  const checkTimerRef = useRef<number | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const [name, setName] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkNote, setCheckNote] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [showCreateInInviteMode, setShowCreateInInviteMode] = useState(false);
  const [pending, startTransition] = useTransition();

  const suggestedName = suggestWorkspaceNameFromEmail(email);
  const trimmedName = name.trim();

  useEffect(() => {
    return () => {
      if (checkTimerRef.current !== null) window.clearTimeout(checkTimerRef.current);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);

    const check = validateWorkspaceName(name);
    if (!check.ok) {
      setFieldError(check.message);
      inputRef.current?.focus();
      return;
    }

    setFieldError(null);
    const formData = new FormData();
    formData.set("name", check.value);

    startTransition(async () => {
      // On success the action redirects to step 2 (/welcome), so only failures return here.
      const result = await createWorkspaceAction(formData);
      if (!result.ok) {
        setServerError(result.message);
        inputRef.current?.focus();
      }
    });
  }

  function handleApplySuggestion() {
    if (!suggestedName || pending) return;
    setName(suggestedName);
    setFieldError(null);
    setServerError(null);
    inputRef.current?.focus();
  }

  function handleCheckInvites() {
    if (checking || pending) return;
    setChecking(true);
    setCheckNote(null);
    router.refresh();
    if (checkTimerRef.current !== null) window.clearTimeout(checkTimerRef.current);
    checkTimerRef.current = window.setTimeout(() => {
      setChecking(false);
      setCheckNote(
        `Still no workspace found for ${email}. Ask the workspace owner to verify the email, or create your own.`,
      );
    }, 1100);
  }

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(email);
      setCopiedEmail(true);
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
      copyTimerRef.current = window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      setCheckNote(`Copy your signed-in address manually: ${email}`);
    }
  }

  const remaining = WORKSPACE_NAME_MAX_LENGTH - name.length;

  const workspaceForm = (
    <form noValidate onSubmit={handleSubmit}>
      <Field
        ref={inputRef}
        appearance="outlined"
        label="Workspace name"
        name="name"
        type="text"
        autoComplete="organization"
        autoFocus={!inviteArrival && emailClaim}
        maxLength={WORKSPACE_NAME_MAX_LENGTH}
        placeholder={suggestedName ? `e.g. ${suggestedName}` : "e.g. Northwind Finance"}
        hint={remaining <= 15 ? `${Math.max(0, remaining)} characters left` : undefined}
        error={fieldError}
        value={name}
        onChange={(event) => {
          setName(event.target.value);
          if (fieldError) setFieldError(null);
          if (serverError) setServerError(null);
        }}
        required
        readOnly={pending}
      />

      <p className="mt-2.5 text-sm text-brand-muted">
        Usually your company or team name. Your teammates will see it.
        {suggestedName && !trimmedName ? (
          <>
            {" "}
            <button type="button" disabled={pending} onClick={handleApplySuggestion} className={TEXT_LINK}>
              Use {suggestedName}
            </button>
          </>
        ) : null}
      </p>

      {serverError ? (
        <Notice tone="danger" className="mt-4 !bg-bad-soft !shadow-none">
          {serverError}
        </Notice>
      ) : null}

      <Button
        type="submit"
        disabled={pending}
        aria-busy={pending || undefined}
        className="group mt-6 min-h-12 w-full gap-2 sm:w-auto sm:min-w-[13rem]"
      >
        {pending ? (
          <>
            <SpinnerIcon />
            Creating workspace…
          </>
        ) : (
          <>
            Create workspace
            <ArrowRightIcon />
          </>
        )}
      </Button>
    </form>
  );

  if (inviteArrival) {
    return (
      <SetupFrame email={email} roleLine="No workspace yet" workspaceName={showCreateInInviteMode ? name : ""}>
        <header>
          <h1 className="font-display text-[1.85rem] font-semibold leading-[1.08] tracking-[-0.025em] text-ink sm:text-[2.25rem]">
            No invite found for this account
          </h1>
          <p className="mt-2.5 max-w-[52ch] text-pretty text-sm leading-relaxed text-brand-muted sm:text-[0.95rem]">
            Invites match the exact email you sign in with. Switch accounts if your teammate invited a different
            address.
          </p>
        </header>

        {!emailClaim ? <EmailClaimWarning email={email} /> : null}

        <section aria-labelledby="invite-primary-heading" className="glass-strong mt-6 rounded-[22px] p-5 sm:p-7">
          <h2 id="invite-primary-heading" className="text-sm font-semibold text-ink">
            Signed in as <span className="break-all">{email}</span>
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
            No workspace membership is linked to this email yet. Sign in with the invited address, or ask your
            workspace owner to confirm the email they added.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <form method="post" action={SIGN_OUT_PATH} className="w-full sm:w-auto">
              <Button variant="primary" type="submit" disabled={pending} className="min-h-11 w-full sm:w-auto">
                Use another account
              </Button>
            </form>
            <Button
              variant="secondary"
              type="button"
              disabled={checking || pending}
              aria-busy={checking || undefined}
              onClick={handleCheckInvites}
              className="min-h-11"
            >
              {checking ? (
                <>
                  <SpinnerIcon />
                  Checking…
                </>
              ) : (
                "Check for invites"
              )}
            </Button>
            <Button variant="ghost" type="button" disabled={pending} onClick={handleCopyEmail} className="min-h-11">
              {copiedEmail ? <CheckIcon /> : <CopyIcon />}
              {copiedEmail ? "Copied email" : "Copy email"}
            </Button>
          </div>

          {checkNote ? (
            <p role="status" className="mt-3.5 text-xs leading-relaxed text-brand-muted">
              {checkNote}
            </p>
          ) : null}
        </section>

        <section aria-labelledby="create-instead-heading" className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 id="create-instead-heading" className="text-sm font-semibold text-ink">
                Starting fresh instead?
              </h2>
              <p className="mt-0.5 text-sm leading-relaxed text-brand-muted">
                Only create a new workspace if you do not need to join your team&apos;s existing one.
              </p>
            </div>
            <Button
              variant="ghost"
              type="button"
              aria-expanded={showCreateInInviteMode}
              onClick={() => setShowCreateInInviteMode((prev) => !prev)}
              className="min-h-10 shrink-0"
            >
              {showCreateInInviteMode ? "Hide form" : "Create a new workspace"}
            </Button>
          </div>
          {showCreateInInviteMode ? <div className="mt-5">{workspaceForm}</div> : null}
        </section>
      </SetupFrame>
    );
  }

  return (
    <SetupFrame
      email={email}
      roleLine="No workspace yet"
      workspaceName={name}
      step={1}
      aside={<WorkspacePreview workspaceName={name} ownerEmail={email} members={[]} step={1} />}
    >
      <header>
        <h1 className="font-display text-[1.95rem] font-semibold leading-[1.05] tracking-[-0.025em] text-ink sm:text-[2.5rem]">
          Create your workspace
        </h1>
        <p className="mt-3 max-w-[46ch] text-pretty text-[0.95rem] leading-relaxed text-brand-muted">
          A workspace holds your agents, spending policies, and approval queue. You start as its owner, and can
          invite your team in the next step.
        </p>
      </header>

      <div className="mt-5 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm text-brand-muted">
        <span aria-hidden="true" className="console-user-avatar !h-6 !w-6 shrink-0 !text-[0.6rem]">
          {initialsFromEmail(email)}
        </span>
        <span className="min-w-0 truncate" title={email}>
          <span className="sr-only">Signed in as </span>
          <span className="font-medium text-ink">{email}</span>
        </span>
        <span aria-hidden="true" className="hidden text-ink/25 sm:inline">
          ·
        </span>
        <form method="post" action={SIGN_OUT_PATH} className="contents">
          <button type="submit" disabled={pending} className={TEXT_LINK}>
            Use another account
          </button>
        </form>
      </div>

      {!emailClaim ? <EmailClaimWarning email={email} /> : null}

      <div className="mt-9">{workspaceForm}</div>

      <section aria-labelledby="invite-help-heading" className="mt-12 border-t border-ink/10 pt-6">
        <h2 id="invite-help-heading" className="text-sm font-semibold text-ink">
          Joining a teammate&apos;s workspace?
        </h2>
        <p className="mt-1 max-w-[50ch] text-pretty text-sm leading-relaxed text-brand-muted">
          You don&apos;t need to create one. Invites only match the exact email you signed in with, so if a teammate
          already added you, check again first.
        </p>
        <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <button
            type="button"
            disabled={checking || pending}
            aria-busy={checking || undefined}
            onClick={handleCheckInvites}
            className={`${TEXT_LINK} inline-flex items-center gap-1.5`}
          >
            {checking ? <SpinnerIcon /> : null}
            {checking ? "Checking…" : "Check for invites"}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={handleCopyEmail}
            className={`${TEXT_LINK} inline-flex items-center gap-1.5`}
          >
            {copiedEmail ? <CheckIcon /> : null}
            {copiedEmail ? "Email copied" : "Copy my email"}
          </button>
        </p>
        {checkNote ? (
          <p role="status" className="mt-2.5 text-sm leading-relaxed text-brand-muted">
            {checkNote}
          </p>
        ) : null}
      </section>
    </SetupFrame>
  );
}

function EmailClaimWarning({ email }: { email: string }) {
  return (
    <Notice tone="warning" className="mt-5 !shadow-none">
      Your sign-in does not include an email claim, so an invite sent to{" "}
      <strong className="font-semibold">{email}</strong> cannot match you yet. An Aegora admin needs to finish the
      Auth0 email setup, then sign in again.
    </Notice>
  );
}
