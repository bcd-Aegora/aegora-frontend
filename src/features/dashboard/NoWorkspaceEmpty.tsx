"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { createWorkspaceAction } from "@/lib/auth/create-workspace-action";
import { signOutAction } from "@/lib/auth/actions";
import { displayNameFromEmail, initialsFromEmail, ROLE_THEME } from "@/lib/auth/role-theme";
import { NavIcon } from "./NavIcon";
import { visibleNav } from "./nav";

type Props = {
  email: string;
  /** False when the access token has no `email` claim, so email invites cannot match. */
  emailClaim: boolean;
};

const NEXT_STEPS = [
  { label: "Overview", detail: "The checklist for your first decided payment" },
  { label: "Agents and budgets", detail: "The same sidebar, unlocked after this step" },
  { label: "Settings → Members", detail: "Invite people once you are the owner" },
] as const;

/**
 * Signed-in, no memberships. Uses the console frame so this step sits between
 * SSO and Overview instead of looking like another sign-in page.
 */
export function NoWorkspaceEmpty({ email, emailClaim }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [pending, startTransition] = useTransition();
  const theme = ROLE_THEME.owner;
  const userName = displayNameFromEmail(email);
  const userInitials = initialsFromEmail(email);
  const nav = visibleNav("owner");
  const groups = ["Control", "Commerce", "Workspace"] as const;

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
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        style={{ background: "var(--brand-indigo)" }}
      >
        Skip to content
      </a>

      <p className="console-demo-banner px-4 py-1.5 text-center text-xs">
        <strong className="font-semibold text-brand-indigo">Signed in</strong>
        {" · "}
        <span>Create a workspace to open the console</span>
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
                            className="console-nav-link console-nav-link--rail cursor-default opacity-55"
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
                <span className="console-rail-identity-role">Owner after you continue</span>
                <span className="console-rail-identity-email" title={email}>
                  {email}
                </span>
              </p>
            </div>
            <form action={signOutAction} className="console-rail-signout-form">
              <button type="submit" className="console-rail-signout" title="Sign out" aria-label="Sign out">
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
                <p className="hidden min-w-0 truncate text-sm font-semibold tracking-tight text-brand-indigo min-[520px]:block">
                  New workspace
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <ThemeToggle variant="icon" />
                <span className="console-network-chip hidden items-center gap-1.5 lg:inline-flex">
                  <span className="stage-dot" aria-hidden="true" />
                  Base Sepolia
                </span>
                <form action={signOutAction} className="md:hidden">
                  <Button variant="secondary" type="submit" className="min-h-10 gap-1.5 px-3" aria-label="Sign out">
                    <SignOutIcon />
                    <span className="max-[399px]:sr-only">Sign out</span>
                  </Button>
                </form>
              </div>
            </div>
          </header>

          <main id="main" tabIndex={-1} className="console-main px-4 py-8 outline-none sm:px-6 md:px-9 md:pt-10 md:pb-16">
            <PageHeader
              compact
              title="Create your workspace"
              eyebrow={<StatusBadge tone="neutral">{`Signed in as ${email}`}</StatusBadge>}
              description="Any signed-in person can create a workspace and becomes its owner. This name is what the console header will show on the next screen."
              next="You become the owner, then Overview opens with the first-payment checklist."
            />

            <div className="mt-6 grid items-start gap-4 lg:grid-cols-[minmax(0,28rem)_minmax(16rem,22rem)]">
              <form
                className="rounded-xl border border-ink/10 bg-white p-4 shadow-[0_1px_2px_#192b7814] sm:p-5"
                action={(formData) => {
                  setError(null);
                  startTransition(async () => {
                    const result = await createWorkspaceAction(formData);
                    if (!result.ok) setError(result.message);
                  });
                }}
              >
                <Field
                  appearance="outlined"
                  label="Workspace name"
                  name="name"
                  type="text"
                  autoComplete="organization"
                  placeholder="Northwind finance"
                  hint="Shown beside the sidebar after you continue"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                  readOnly={pending}
                />
                {error ? (
                  <Notice tone="danger" className="mt-3 !bg-bad-soft !shadow-none">
                    {error}
                  </Notice>
                ) : null}
                <Button type="submit" disabled={pending} className="mt-4 min-h-11">
                  {pending ? "Opening console…" : "Continue to Overview"}
                </Button>
              </form>

              <aside className="rounded-xl border border-ink/10 bg-white p-4 shadow-[0_1px_2px_#192b7814] sm:p-5">
                <h2 className="font-display text-lg font-semibold tracking-tight text-brand-indigo">
                  What opens next
                </h2>
                <ol className="mt-3 grid gap-3">
                  {NEXT_STEPS.map((step, index) => (
                    <li key={step.label} className="flex gap-3 text-sm">
                      <span
                        aria-hidden="true"
                        className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[color-mix(in_srgb,var(--brand-indigo)_8%,white)] text-xs font-bold text-brand-indigo"
                      >
                        {index + 1}
                      </span>
                      <span>
                        <span className="block font-semibold text-ink">{step.label}</span>
                        <span className="block text-brand-muted">{step.detail}</span>
                      </span>
                    </li>
                  ))}
                </ol>
                <div className="mt-4 border-t border-ink/10 pt-4">
                  <p className="text-sm font-semibold text-brand-indigo">Were you invited?</p>
                  <p className="mt-1 text-sm leading-relaxed text-brand-muted">
                    If an owner added {email}, you already have access. Ask them to confirm the email, then check
                    again. Creating your own workspace is only for starting fresh.
                  </p>
                  <button
                    type="button"
                    disabled={checking}
                    onClick={() => {
                      setChecking(true);
                      router.refresh();
                      window.setTimeout(() => setChecking(false), 1200);
                    }}
                    className="mt-3 inline-flex min-h-10 items-center rounded-xl border border-brand-indigo/20 px-4 text-sm font-semibold text-brand-indigo hover:bg-[var(--surface-hover)] disabled:opacity-60"
                  >
                    {checking ? "Checking…" : "Check again"}
                  </button>
                  {!emailClaim ? (
                    <Notice tone="warning" className="mt-3 !shadow-none">
                      Your sign-in does not include an email address, so an invite sent to {email} cannot match you
                      yet. An admin of Aegora needs to finish the Auth0 email setup, then sign in again.
                    </Notice>
                  ) : null}
                </div>
              </aside>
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
