"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useState,
  type CSSProperties,
} from "react";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { Button } from "@/components/ui/Button";
import { ApiClient } from "@/lib/api/client";
import { DEMO_ROLE_PROFILES } from "@/lib/auth/demo";
import { signOutAction } from "@/lib/auth/actions";
import {
  ROLE_THEME,
  displayNameFromEmail,
  initialsFromEmail,
} from "@/lib/auth/role-theme";
import type { Session } from "@/lib/auth/types";
import { CommandPalette } from "./CommandPalette";
import { ConsoleNav } from "./ConsoleNav";
import { DemoRoleSwitcher } from "./DemoRoleSwitcher";

const RAIL_STORAGE_KEY = "aegora.console.rail";

type Props = {
  session: Session;
  children: React.ReactNode;
};

/**
 * Console chrome tuned to landing craft: pearl opal ground, indigo ink, quiet role accents.
 * Username lives in the sidebar (preferred). Header keeps workspace + tools only.
 */
export function ConsoleShell({ session, children }: Props) {
  const live = new ApiClient().isConfigured();
  const theme = ROLE_THEME[session.role];
  const userName = displayNameFromEmail(session.email);
  const userInitials = initialsFromEmail(session.email);
  const [collapsed, setCollapsed] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(RAIL_STORAGE_KEY);
      if (stored === "collapsed") setCollapsed(true);
    } catch {
      /* ignore private-mode storage failures */
    }
    setHydrated(true);
  }, []);

  const toggleRail = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          RAIL_STORAGE_KEY,
          next ? "collapsed" : "expanded",
        );
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const roleVars = {
    "--role-accent": theme.accent,
    "--role-accent-hover": theme.accentHover,
    "--role-wash": theme.wash,
    "--role-banner-bg": theme.bannerBg,
    "--role-banner-fg": theme.bannerFg,
    "--role-rail-glow": theme.railGlow,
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

      <p className="console-demo-banner px-4 py-1.5 text-center text-xs">
        <strong className="font-semibold">Demo session</strong>
        {" · "}
        <span className="console-banner-role">{theme.label}</span>
        {" · "}
        {live
          ? "API connected. Role switcher maps to Matrix A. No settlement."
          : "Illustrative data only — no payment is ever sent."}
      </p>

      <div className="console-shell">
        <aside className="console-rail" aria-label="Console navigation">
          <div className="console-rail-glow" aria-hidden="true" />
          <div className="console-rail-brand-row">
            <Link
              href="/overview"
              aria-label="Aegora overview"
              className="console-rail-brand"
            >
              {collapsed ? (
                <Image
                  src="/aeri/aegora-brand-mark.png"
                  width={36}
                  height={36}
                  alt=""
                  className="h-9 w-9 object-contain"
                />
              ) : (
                <BrandWordmark />
              )}
            </Link>
            <button
              type="button"
              className="console-rail-toggle"
              onClick={toggleRail}
              aria-expanded={!collapsed}
              aria-controls="console-rail-nav"
              title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              <RailToggleIcon collapsed={collapsed} />
              <span className="sr-only">
                {collapsed ? "Expand sidebar" : "Collapse sidebar"}
              </span>
            </button>
          </div>

          <div id="console-rail-nav" className="console-rail-scroll">
            <ConsoleNav
              key={`${session.role}-${collapsed ? "c" : "e"}`}
              variant="rail"
              role={session.role}
              collapsed={collapsed}
            />
          </div>

          <div className="console-rail-footer">
            <div
              className={`console-rail-identity ${collapsed ? "console-rail-identity--collapsed" : ""}`}
            >
              {collapsed ? (
                <span
                  className="console-user-avatar console-user-avatar--sm"
                  title={`${userName} · ${theme.label}`}
                  aria-label={`${userName}, ${theme.label}`}
                >
                  {userInitials}
                </span>
              ) : (
                <>
                  <div className="console-rail-user">
                    <span className="console-user-avatar" aria-hidden="true">
                      {userInitials}
                    </span>
                    <p className="console-rail-identity-copy">
                      <span className="console-rail-identity-name">{userName}</span>
                      <span className="block truncate" title={session.email}>
                        {session.email}
                      </span>
                    </p>
                  </div>
                  <div className="console-rail-identity-meta">
                    <span className="console-role-chip" title={`Demo role: ${theme.label}`}>
                      {theme.chip}
                    </span>
                    <span className="console-rail-identity-role">{theme.label}</span>
                  </div>
                </>
              )}
            </div>

            {!collapsed ? (
              <p className="console-rail-footnote">
                <span className="font-semibold text-brand-indigo">Test network.</span>{" "}
                Base Sepolia only. No real funds move in this demo.
              </p>
            ) : (
              <p
                className="console-rail-footnote console-rail-footnote--collapsed"
                title="Base Sepolia · test network"
              >
                <span className="console-rail-net-dot" aria-hidden="true" />
                <span className="sr-only">Base Sepolia test network</span>
              </p>
            )}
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
                  <BrandWordmark />
                </Link>
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-sm font-semibold tracking-tight text-brand-indigo">
                    {session.workspaceName}
                  </p>
                  <p className="truncate text-xs text-brand-muted md:hidden">
                    {userName} · {DEMO_ROLE_PROFILES[session.role].label}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <DemoRoleSwitcher role={session.role} />
                <CommandPalette />
                <span className="console-network-chip hidden items-center gap-1.5 lg:inline-flex">
                  <span className="stage-dot" aria-hidden="true" />
                  Base Sepolia
                </span>
                <form action={signOutAction}>
                  <Button variant="secondary" type="submit" className="min-h-10 px-3.5">
                    Sign out
                  </Button>
                </form>
              </div>
            </div>
            <div className="border-t border-[#192b7814] md:hidden">
              <div className="flex items-center gap-2 px-3 pt-2">
                <span className="console-user-avatar console-user-avatar--sm" aria-hidden="true">
                  {userInitials}
                </span>
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-xs font-semibold text-brand-indigo">{userName}</p>
                  <p className="truncate text-[0.65rem] text-brand-muted">{theme.label}</p>
                </div>
                <span className="console-role-chip ml-auto">{theme.chip}</span>
              </div>
              <ConsoleNav key={`bar-${session.role}`} variant="bar" role={session.role} />
            </div>
          </header>

          <main
            id="main"
            tabIndex={-1}
            className="console-main px-4 py-7 outline-none sm:px-6 md:px-8 md:pt-8 md:pb-14"
          >
            <div className="mx-auto w-full max-w-6xl">{children}</div>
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
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`transition-transform duration-200 ease-[var(--ease)] ${collapsed ? "rotate-180" : ""}`}
    >
      <path d="M12.5 4.5 7.5 10l5 5.5" />
      <path d="M4.5 3.5v13" opacity="0.45" />
    </svg>
  );
}
