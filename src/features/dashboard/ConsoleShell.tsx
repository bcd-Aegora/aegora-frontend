"use client";

import Link from "@/components/ui/HardLink";
import {
  useCallback,
  useEffect,
  useSyncExternalStore,
  type CSSProperties,
} from "react";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { ApiClient } from "@/lib/api/client";
import { SIGN_OUT_PATH } from "@/lib/auth/sign-out";
import {
  ROLE_THEME,
  displayNameFromEmail,
  initialsFromEmail,
} from "@/lib/auth/role-theme";
import type { ApiWorkspaceSummary } from "@/lib/api/types";
import type { Session } from "@/lib/auth/types";
import { IncidentBar } from "@/features/incidents/IncidentBar";
import { ApprovalsSync } from "@/features/approvals/ApprovalsSync";
import { IncidentsSync } from "@/features/incidents/IncidentsSync";
import { StopPaymentsControl } from "@/features/incidents/StopPaymentsControl";
import { CommandPalette } from "./CommandPalette";
import { ConsoleNav } from "./ConsoleNav";
import { ConsoleTour } from "./ConsoleTour";
import { DemoRoleSwitcher } from "./DemoRoleSwitcher";
import { WorkspaceMenu } from "./WorkspaceMenu";

const RAIL_STORAGE_KEY = "aegora.console.rail";

/** No-op subscribe: client snapshot is constantly `true` after mount. */
const subscribeHydrated = () => () => {};

type RailListener = () => void;
const railListeners = new Set<RailListener>();

/** Below this width the rail starts collapsed, so tablet content keeps room. A saved choice still wins. */
const NARROW_QUERY = "(max-width: 1023px)";

function subscribeRail(onStoreChange: RailListener) {
  railListeners.add(onStoreChange);
  window.addEventListener("storage", onStoreChange);
  const narrow = window.matchMedia(NARROW_QUERY);
  narrow.addEventListener("change", onStoreChange);
  return () => {
    railListeners.delete(onStoreChange);
    window.removeEventListener("storage", onStoreChange);
    narrow.removeEventListener("change", onStoreChange);
  };
}

function readRailCollapsed(): boolean {
  try {
    const saved = window.localStorage.getItem(RAIL_STORAGE_KEY);
    if (saved === "collapsed") return true;
    if (saved === "expanded") return false;
  } catch {
    /* fall through to the width default */
  }
  return window.matchMedia(NARROW_QUERY).matches;
}

function writeRailCollapsed(next: boolean) {
  try {
    window.localStorage.setItem(
      RAIL_STORAGE_KEY,
      next ? "collapsed" : "expanded",
    );
  } catch {
    /* ignore private-mode storage failures */
  }
  railListeners.forEach((listener) => listener());
}

function getRailServerSnapshot() {
  return false;
}

type Props = {
  session: Session;
  workspaces: ApiWorkspaceSummary[];
  children: React.ReactNode;
};

/**
 * Console chrome tuned to landing craft: pearl opal ground, indigo ink, quiet role accents.
 * Account identity + Sign out live in the rail footer. Header keeps workspace + tools;
 * on phones (rail hidden) Sign out stays in the topbar.
 */
export function ConsoleShell({ session, workspaces, children }: Props) {
  const live = new ApiClient().isConfigured();
  const theme = ROLE_THEME[session.role];
  const userName = displayNameFromEmail(session.email);
  const userInitials = initialsFromEmail(session.email);
  const hydrated = useSyncExternalStore(
    subscribeHydrated,
    () => true,
    () => false,
  );
  const collapsed = useSyncExternalStore(
    subscribeRail,
    readRailCollapsed,
    getRailServerSnapshot,
  );

  const toggleRail = useCallback(() => {
    writeRailCollapsed(!readRailCollapsed());
  }, []);

  /* "[" toggles the rail (ignored while typing or with modifiers). */
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "[" || event.metaKey || event.ctrlKey || event.altKey) return;
      const el = event.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
      toggleRail();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleRail]);

  const roleVars = {
    "--role-accent": theme.accent,
    "--role-accent-hover": theme.accentHover,
  } as CSSProperties;

  return (
    <div
      className={`console-backdrop min-h-dvh text-ink ${hydrated ? "console-rail-ready" : ""}`}
      data-demo-role={session.role}
      data-rail={collapsed ? "collapsed" : "expanded"}
      style={roleVars}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
        style={{ background: "var(--brand-indigo)" }}
      >
        Skip to content
      </a>

      {/* One line at every width: the sticky header below is placed by this height. */}
      <p className="console-demo-banner px-4 py-1.5 text-center text-xs">
        {session.kind === "demo" ? (
          <>
            <strong className="font-semibold">Demo session</strong>
            {" · "}
            <span className="sm:hidden">{live ? "No settlement." : "No payment is sent."}</span>
            <span className="hidden sm:inline">
              {live
                ? "API connected. Role switcher maps to Matrix A. No settlement."
                : "Illustrative data only — no payment is ever sent."}
            </span>
          </>
        ) : (
          <>
            <strong className="font-semibold">Base Sepolia</strong>
            {" · "}
            <span className="sm:hidden">Test network.</span>
            <span className="hidden sm:inline">
              Test network — policy decisions are live, no real funds move.
            </span>
          </>
        )}
      </p>

      <div className="console-shell">
        <aside className="console-rail" aria-label="Console navigation">
          <div className="console-rail-brand-row">
            <Link
              href="/overview"
              aria-label="Aegora overview"
              className="console-rail-brand"
            >
              <span className="console-rail-brand-inner">
                <BrandWordmark />
              </span>
            </Link>
          </div>

          <button
            type="button"
            className="console-rail-handle"
            onClick={toggleRail}
            aria-expanded={!collapsed}
            aria-controls="console-rail-nav"
            aria-keyshortcuts="["
            title={collapsed ? "Expand sidebar  [" : "Collapse sidebar  ["}
          >
            <RailToggleIcon collapsed={collapsed} />
            <span className="sr-only">
              {collapsed ? "Expand sidebar" : "Collapse sidebar"}
            </span>
          </button>

          <div id="console-rail-nav" className="console-rail-scroll" data-tour="nav">
            <ConsoleNav variant="rail" role={session.role} collapsed={collapsed} />
          </div>

          <div className="console-rail-footer">
            <div className="console-rail-user">
              <span className="console-user-avatar" aria-hidden="true">
                {userInitials}
              </span>
              <p className="console-rail-identity-copy">
                <span className="console-rail-identity-name">{userName}</span>
                <span className="console-rail-identity-role">{theme.label}</span>
                <span className="console-rail-identity-email" title={session.email}>
                  {session.email}
                </span>
              </p>
            </div>

            <form method="post" action={SIGN_OUT_PATH} className="console-rail-signout-form">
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
                <Link
                  href="/overview"
                  aria-label="Aegora overview"
                  className="shrink-0 md:hidden"
                >
                  <BrandWordmark markOnlyOnNarrow />
                </Link>
                <div className="hidden min-w-0 min-[520px]:block" data-tour="workspace">
                  {session.kind === "oidc" && workspaces.length > 0 ? (
                    <WorkspaceMenu
                      currentId={session.workspaceId}
                      currentName={session.workspaceName}
                      workspaces={workspaces}
                    />
                  ) : (
                    <p className="truncate text-sm font-semibold tracking-tight text-brand-indigo">
                      {session.workspaceName}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 max-[399px]:gap-1.5 sm:gap-3">
                <StopPaymentsControl role={session.role} workspaceId={session.workspaceId} />
                {session.kind === "demo" ? (
                  <DemoRoleSwitcher role={session.role} email={session.email} />
                ) : null}
                <CommandPalette role={session.role} canCreateWorkspace={session.kind === "oidc"} />
                <ThemeToggle variant="icon" className="max-[399px]:!min-w-10" />
                <span className="console-network-chip hidden items-center gap-1.5 lg:inline-flex">
                  <span className="stage-dot" aria-hidden="true" />
                  Base Sepolia
                </span>
                {/* Rail is md+ only; keep Sign out reachable on phones. */}
                <form method="post" action={SIGN_OUT_PATH} className="md:hidden">
                  <Button
                    variant="secondary"
                    type="submit"
                    className="min-h-10 gap-1.5 px-3 max-[399px]:!px-2.5"
                    aria-label="Sign out"
                  >
                    <SignOutIcon />
                    <span className="max-[399px]:sr-only">Sign out</span>
                  </Button>
                </form>
              </div>
            </div>
            <div className="border-t border-ink/5 md:hidden" data-tour="nav">
              <ConsoleNav key={`bar-${session.role}`} variant="bar" role={session.role} />
            </div>
          </header>

          <main
            id="main"
            tabIndex={-1}
            data-tour="main"
            className="console-main px-4 py-8 outline-none sm:px-6 md:px-9 md:pt-10 md:pb-16"
          >
            <div className="mx-auto w-full max-w-6xl">
              <IncidentsSync workspaceId={session.workspaceId} />
              <ApprovalsSync workspaceId={session.workspaceId} />
              <IncidentBar role={session.role} workspaceId={session.workspaceId} />
              <ConsoleTour workspaceId={session.workspaceId} />
              {children}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

function RailToggleIcon({ collapsed }: { collapsed: boolean }) {
  return (
    <svg
      viewBox="0 0 20 20"
      width="14"
      height="14"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="console-rail-handle-icon"
      data-collapsed={collapsed}
    >
      <path d="M12 4.5 6.5 10l5.5 5.5" />
    </svg>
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
