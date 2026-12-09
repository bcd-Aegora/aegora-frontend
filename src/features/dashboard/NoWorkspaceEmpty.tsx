"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { createWorkspaceAction } from "@/lib/auth/create-workspace-action";
import { signOutAction } from "@/lib/auth/actions";
import { displayNameFromEmail, initialsFromEmail, ROLE_THEME } from "@/lib/auth/role-theme";
import { NavIcon } from "./NavIcon";
import { visibleNav } from "./nav";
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

/**
 * Signed-in, no memberships. Keeps the real console frame so this step sits
 * naturally between sign-in and Overview instead of looking like another login screen.
 */
export function NoWorkspaceEmpty({ email, emailClaim }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const inviteArrival = isInviteArrival(searchParams.get("invited"));

  const inputRef = useRef<HTMLInputElement>(null);
  const inviteSectionRef = useRef<HTMLElement>(null);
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

  const theme = ROLE_THEME.owner;
  const userName = displayNameFromEmail(email);
  const userInitials = initialsFromEmail(email);
  const nav = visibleNav("owner");
  const groups = ["Control", "Commerce", "Workspace"] as const;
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
        `Still no workspace found for ${email}. Ask the workspace owner to verify the email, or create your own above.`,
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
  const fieldHint =
    remaining <= 15
      ? `${Math.max(0, remaining)} characters left`
      : "Shown in the console header above.";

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
        hint={fieldHint}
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

      {suggestedName && !trimmedName ? (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-brand-muted">
          <span>From your email domain:</span>
          <button
            type="button"
            disabled={pending}
            onClick={handleApplySuggestion}
            className="inline-flex min-h-8 cursor-pointer items-center rounded-lg border border-ink/15 bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-brand-indigo transition-colors duration-150 hover:bg-[var(--surface-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--brand-indigo)_35%,transparent)] disabled:opacity-50"
          >
            Use {suggestedName}
          </button>
        </div>
      ) : null}

      {serverError ? (
        <Notice tone="danger" className="mt-4 !bg-bad-soft !shadow-none">
          {serverError}
        </Notice>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button
          type="submit"
          disabled={pending}
          aria-busy={pending || undefined}
          className="min-h-11 w-full sm:w-auto sm:min-w-[12.5rem]"
        >
          {pending ? (
            <>
              <SpinnerIcon />
              Creating workspace…
            </>
          ) : (
            "Create workspace"
          )}
        </Button>
      </div>

      <dl className="mt-6 grid grid-cols-1 gap-3 border-t border-ink/10 pt-4 text-xs sm:grid-cols-3">
        <div>
          <dt className="text-brand-muted">Your role</dt>
          <dd className="mt-0.5 font-semibold text-ink">Owner</dd>
        </div>
        <div>
          <dt className="text-brand-muted">Network</dt>
          <dd className="mt-0.5 font-semibold text-ink">Base Sepolia (test)</dd>
        </div>
        <div>
          <dt className="text-brand-muted">Opens next</dt>
          <dd className="mt-0.5 font-semibold text-ink">Overview checklist</dd>
        </div>
      </dl>
    </form>
  );

  return (
    <div
      className="console-backdrop console-rail-ready min-h-dvh text-ink"
      data-rail="expanded"
      style={
        {
          "--role-accent": theme.accent,
          "--role-accent-hover": theme.accentHover,
        } as React.CSSProperties
      }
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--brand-on-fill)]"
        style={{ background: "var(--brand-fill)" }}
      >
        Skip to content
      </a>

      <p className="console-demo-banner px-4 py-1.5 text-center text-xs">
        <strong className="font-semibold text-brand-indigo">Signed in</strong>
        {" · "}
        <span>Name a workspace to open the console</span>
      </p>

      <div className="console-shell">
        <aside className="console-rail" aria-label="Console navigation">
          <div className="console-rail-brand-row">
            <span className="console-rail-brand" aria-label="Aegora">
              <span className="console-rail-brand-inner">
                <BrandWordmark />
              </span>
            </span>
          </div>

          <div className="console-rail-scroll">
            <p className="px-3 pb-2 text-[0.72rem] leading-snug text-brand-muted">
              Unlocks once your workspace is created.
            </p>
            <nav aria-label="Console" className="console-rail-nav">
              {groups.map((group) => {
                const items = nav.filter((item) => item.group === group);
                if (items.length === 0) return null;
                return (
                  <div key={group} className="console-nav-section">
                    <p className="console-nav-group">
                      <span className="console-nav-group-text">{group}</span>
                    </p>
                    <ul className="console-nav-list">
                      {items.map((item) => (
                        <li key={item.href}>
                          <span
                            className="console-nav-link console-nav-link--rail cursor-default opacity-50"
                            title="Available after you create a workspace"
                            aria-disabled="true"
                          >
                            <span className="console-nav-icon">
                              <NavIcon name={item.icon} />
                            </span>
                            <span className="console-nav-label">{item.label}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </nav>
          </div>

          <div className="console-rail-footer">
            <div className="console-rail-user">
              <span className="console-user-avatar" aria-hidden="true">
                {userInitials}
              </span>
              <p className="console-rail-identity-copy">
                <span className="console-rail-identity-name">{userName}</span>
                <span className="console-rail-identity-role">No workspace yet</span>
                <span className="console-rail-identity-email" title={email}>
                  {email}
                </span>
              </p>
            </div>
            <form action={signOutAction} className="console-rail-signout-form">
              <button
                type="submit"
                className="console-rail-signout"
                title="Sign out"
                aria-label="Sign out"
              >
                <SignOutIcon />
                <span className="console-rail-signout-label">Sign out</span>
              </button>
            </form>
            <p className="console-rail-netline" title="Base Sepolia · test network">
              <span className="console-rail-net-dot" aria-hidden="true" />
              <span className="console-rail-netline-text">Base Sepolia · test network</span>
            </p>
          </div>
        </aside>

        <div className="console-main-column min-w-0">
          <header className="console-topbar">
            <div className="console-topbar-row">
              <div className="flex min-w-0 items-center gap-3">
                <span className="shrink-0 md:hidden" aria-hidden="true">
                  <BrandWordmark markOnlyOnNarrow />
                </span>
                <p
                  className={`hidden min-w-0 truncate text-sm font-semibold tracking-tight transition-colors duration-150 min-[520px]:block ${
                    trimmedName ? "text-brand-indigo" : "text-brand-muted"
                  }`}
                >
                  {trimmedName || "New workspace"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <ThemeToggle variant="icon" />
                <span className="console-network-chip hidden items-center gap-1.5 lg:inline-flex">
                  <span className="stage-dot" aria-hidden="true" />
                  Base Sepolia
                </span>
                <form action={signOutAction} className="md:hidden">
                  <Button
                    variant="secondary"
                    type="submit"
                    className="min-h-10 gap-1.5 px-3"
                    aria-label="Sign out"
                  >
                    <SignOutIcon />
                    <span className="max-[399px]:sr-only">Sign out</span>
                  </Button>
                </form>
              </div>
            </div>
          </header>

          <main
            id="main"
            tabIndex={-1}
            className="console-main px-4 py-8 outline-none sm:px-6 md:px-10 md:pt-14 md:pb-20"
          >
            <div className="mx-auto w-full max-w-[36rem]">
              <header>
                <h1 className="font-display text-[1.85rem] font-semibold leading-[1.08] tracking-[-0.025em] text-ink sm:text-[2.25rem]">
                  {inviteArrival ? "No invite found for this account" : "Create your workspace"}
                </h1>
                <p className="mt-2.5 max-w-[52ch] text-sm leading-relaxed text-brand-muted sm:text-[0.95rem]">
                  {inviteArrival
                    ? "Invites match the exact email you sign in with. Switch accounts if your teammate invited a different address."
                    : "A workspace holds your agents, spending policies, and approval queue. You start as its owner."}
                </p>
              </header>

              {!emailClaim ? (
                <Notice tone="warning" className="mt-5 !shadow-none">
                  Your sign-in does not include an email claim, so an invite sent to{" "}
                  <strong className="font-semibold">{email}</strong> cannot match you yet. An
                  Aegora admin needs to finish the Auth0 email setup, then sign in again.
                </Notice>
              ) : null}

              {inviteArrival ? (
                <>
                  <section
                    aria-labelledby="invite-primary-heading"
                    className="glass-strong mt-6 rounded-[22px] p-5 sm:p-7"
                  >
                    <h2 id="invite-primary-heading" className="text-sm font-semibold text-ink">
                      Signed in as <span className="break-all">{email}</span>
                    </h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
                      No workspace membership is linked to this email yet. Sign in with the invited
                      address, or ask your workspace owner to confirm the email they added.
                    </p>

                    <div className="mt-5 flex flex-wrap items-center gap-2.5">
                      <form action={signOutAction} className="w-full sm:w-auto">
                        <Button
                          variant="primary"
                          type="submit"
                          disabled={pending}
                          className="min-h-11 w-full sm:w-auto"
                        >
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

                      <Button
                        variant="ghost"
                        type="button"
                        disabled={pending}
                        onClick={handleCopyEmail}
                        className="min-h-11"
                      >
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

                  <section
                    aria-labelledby="create-instead-heading"
                    className="glass-thin mt-5 rounded-[22px] p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 id="create-instead-heading" className="text-sm font-semibold text-ink">
                          Starting fresh instead?
                        </h2>
                        <p className="mt-0.5 text-xs leading-relaxed text-brand-muted">
                          Only create a new workspace if you do not need to join your team&apos;s
                          existing one.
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

                    {showCreateInInviteMode ? (
                      <div className="mt-4 border-t border-ink/10 pt-4">{workspaceForm}</div>
                    ) : null}
                  </section>
                </>
              ) : (
                <>
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-ink/10 bg-[color-mix(in_srgb,var(--surface)_65%,transparent)] px-3.5 py-2.5 text-xs text-brand-muted">
                    <span className="min-w-0 truncate">
                      Signed in as{" "}
                      <strong className="font-semibold text-ink">{email}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        inviteSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
                        inviteSectionRef.current?.focus();
                      }}
                      className="shrink-0 cursor-pointer font-semibold text-brand-indigo underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color-mix(in_srgb,var(--brand-indigo)_35%,transparent)]"
                    >
                      Expecting an invite?
                    </button>
                  </div>

                  <div className="glass-strong mt-4 rounded-[22px] p-5 sm:p-7">{workspaceForm}</div>

                  <section
                    ref={inviteSectionRef}
                    tabIndex={-1}
                    aria-labelledby="invite-help-heading"
                    className="glass-thin mt-5 rounded-[22px] p-4 outline-none sm:p-5"
                  >
                    <h2 id="invite-help-heading" className="text-sm font-semibold text-ink">
                      Expecting an invite?
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-brand-muted">
                      Invites match{" "}
                      <strong className="font-semibold text-ink break-all">{email}</strong>. If a
                      teammate already added you, check again instead of creating a new workspace.
                    </p>

                    <div className="mt-3.5 flex flex-wrap items-center gap-2">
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

                      <Button
                        variant="ghost"
                        type="button"
                        disabled={pending}
                        onClick={handleCopyEmail}
                        className="min-h-11"
                      >
                        {copiedEmail ? <CheckIcon /> : <CopyIcon />}
                        {copiedEmail ? "Copied email" : "Copy email"}
                      </Button>

                      <form action={signOutAction}>
                        <Button
                          variant="ghost"
                          type="submit"
                          disabled={pending}
                          className="min-h-11"
                        >
                          Use another account
                        </Button>
                      </form>
                    </div>

                    {checkNote ? (
                      <p role="status" className="mt-3 text-xs leading-relaxed text-brand-muted">
                        {checkNote}
                      </p>
                    ) : null}
                  </section>
                </>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

function SignOutIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M6.25 3.25H3.75a1 1 0 0 0-1 1v7.5a1 1 0 0 0 1 1h2.5" />
      <path d="M10.25 10.75 13.25 8l-3-2.75" />
      <path d="M13 8H6.25" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="5.5" y="5.5" width="7.5" height="7.5" rx="1.5" />
      <path d="M10.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5H4A1.5 1.5 0 0 0 2.5 4v5A1.5 1.5 0 0 0 4 10.5h1.5" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="m3.5 8.5 3 3 6-7" />
    </svg>
  );
}

function SpinnerIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      aria-hidden="true"
      className="shrink-0 animate-spin motion-reduce:animate-none"
    >
      <circle cx="8" cy="8" r="5.5" strokeOpacity="0.25" />
      <path d="M13.5 8a5.5 5.5 0 0 0-5.5-5.5" />
    </svg>
  );
}
