import type { CSSProperties, ReactNode } from "react";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { SIGN_OUT_PATH } from "@/lib/auth/sign-out";
import { displayNameFromEmail, initialsFromEmail, ROLE_THEME } from "@/lib/auth/role-theme";
import { NavIcon } from "@/features/dashboard/NavIcon";
import { visibleNav } from "@/features/dashboard/nav";
import { SignOutIcon } from "./setupIcons";

export const SETUP_STEP_COUNT = 2;

type Props = {
  email: string;
  /** Second line under the user's name in the rail, e.g. "No workspace yet" or "Owner". */
  roleLine: string;
  /** Live name for the topbar; empty shows a placeholder. */
  workspaceName: string;
  /** Wizard position. Omit on screens that are not part of creating a workspace (invite-first). */
  step?: 1 | 2;
  /** Shown beside the content from `lg`, below it on smaller screens. */
  aside?: ReactNode;
  /** Closing actions. Under the content on desktop; after the aside on small screens. */
  footer?: ReactNode;
  children: ReactNode;
};

const GROUPS = ["Control", "Commerce", "Workspace"] as const;

/**
 * The console frame for workspace setup: same banner, rail and topbar as ConsoleShell, with the
 * navigation locked. Setup reads as the first screen of the console, not another login page.
 */
export function SetupFrame({ email, roleLine, workspaceName, step, aside, footer, children }: Props) {
  const theme = ROLE_THEME.owner;
  const nav = visibleNav("owner");
  const trimmedName = workspaceName.trim();

  return (
    <div
      className="console-backdrop console-rail-ready min-h-dvh text-ink"
      data-rail="expanded"
      style={{ "--role-accent": theme.accent, "--role-accent-hover": theme.accentHover } as CSSProperties}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--brand-on-fill)]"
        style={{ background: "var(--brand-fill)" }}
      >
        Skip to content
      </a>

      {/* Same environment line as ConsoleShell for real sessions. One line at every width. */}
      <p className="console-demo-banner px-4 py-1.5 text-center text-xs">
        <strong className="font-semibold">Base Sepolia</strong>
        {" · "}
        <span className="sm:hidden">Test network.</span>
        <span className="hidden sm:inline">Test network — policy decisions are live, no real funds move.</span>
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
              {step === 2 ? "Opens when you continue to the console." : "Unlocks once your workspace is created."}
            </p>
            <nav aria-label="Console" className="console-rail-nav">
              {GROUPS.map((group) => {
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
                {initialsFromEmail(email)}
              </span>
              <p className="console-rail-identity-copy">
                <span className="console-rail-identity-name">{displayNameFromEmail(email)}</span>
                <span className="console-rail-identity-role">{roleLine}</span>
                <span className="console-rail-identity-email" title={email}>
                  {email}
                </span>
              </p>
            </div>
            <form method="post" action={SIGN_OUT_PATH} className="console-rail-signout-form">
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
                <p
                  className={`hidden min-w-0 truncate text-sm font-semibold tracking-tight transition-colors duration-150 min-[520px]:block ${
                    trimmedName ? "text-brand-indigo" : "text-brand-muted"
                  }`}
                >
                  {trimmedName || "New workspace"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                {step ? <SetupProgress step={step} /> : null}
                <ThemeToggle variant="icon" />
                <span className="console-network-chip hidden items-center gap-1.5 lg:inline-flex">
                  <span className="stage-dot" aria-hidden="true" />
                  Base Sepolia
                </span>
                <form method="post" action={SIGN_OUT_PATH} className="md:hidden">
                  <Button variant="secondary" type="submit" className="min-h-10 gap-1.5 px-3" aria-label="Sign out">
                    <SignOutIcon />
                  </Button>
                </form>
              </div>
            </div>
          </header>

          <main
            id="main"
            tabIndex={-1}
            className="console-main px-4 pt-8 pb-16 outline-none sm:px-6 md:px-10 md:pt-14 md:pb-20"
          >
            {aside ? (
              <div className="mx-auto grid w-full max-w-[66rem] gap-x-16 gap-y-10 lg:grid-cols-[minmax(0,32rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr] xl:gap-x-24">
                <div className="min-w-0">{children}</div>
                <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pt-1">{aside}</div>
                {footer ? <div className="min-w-0 lg:col-start-1 lg:row-start-2">{footer}</div> : null}
              </div>
            ) : (
              <div className="mx-auto w-full max-w-[36rem]">
                {children}
                {footer}
              </div>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

/** "Step 1 of 2" with two short segments, kept in the topbar so it never competes with the heading. */
function SetupProgress({ step }: { step: 1 | 2 }) {
  return (
    <div className="flex items-center gap-2.5" role="group" aria-label={`Setup, step ${step} of ${SETUP_STEP_COUNT}`}>
      <span aria-hidden="true" className="flex gap-1">
        {Array.from({ length: SETUP_STEP_COUNT }, (_, index) => (
          <span
            key={index}
            className={`h-1 w-5 rounded-full transition-colors duration-300 ${
              index < step ? "bg-[var(--brand-fill)]" : "bg-ink/15"
            }`}
          />
        ))}
      </span>
      <span aria-hidden="true" className="text-xs font-semibold tabular-nums text-brand-muted">
        {step} of {SETUP_STEP_COUNT}
      </span>
    </div>
  );
}
