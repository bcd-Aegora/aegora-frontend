import Link from "next/link";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { Button } from "@/components/ui/Button";
import { ApiClient } from "@/lib/api/client";
import { signOutAction } from "@/lib/auth/actions";
import type { Session } from "@/lib/auth/types";
import { CommandPalette } from "./CommandPalette";
import { ConsoleNav } from "./ConsoleNav";

type Props = {
  session: Session;
  children: React.ReactNode;
};

/**
 * Banner spans full width. Desktop: logo lives in the rail; topbar is workspace chrome.
 * Mobile: rail hides, so the logo appears in the topbar instead.
 */
export function DashboardShell({ session, children }: Props) {
  // Same check the pages use, so the banner never contradicts their "Live API" badge.
  const live = new ApiClient().isConfigured();
  return (
    <div className="console-backdrop min-h-dvh text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-brand-indigo focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <p className="console-demo-banner px-4 py-1.5 text-center text-xs">
        <strong className="font-semibold">Demo session.</strong>{" "}
        {live
          ? "Connected to the API. Settlement is not wired, so no payment is sent."
          : "Data is illustrative and no payment is ever sent."}
      </p>

      <div className="console-shell">
        <aside className="console-rail">
          <div className="console-rail-glow" aria-hidden="true" />
          <div className="console-rail-scroll">
            <Link href="/overview" aria-label="Aegora overview" className="console-rail-brand">
              <BrandWordmark />
            </Link>
            <ConsoleNav variant="rail" />
            <p className="console-rail-footnote">
              <span className="font-semibold text-brand-indigo">Test network.</span> Base Sepolia
              only. No real funds move in this demo.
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
                  <BrandWordmark />
                </Link>
                <div className="min-w-0 leading-tight">
                  <p className="truncate text-sm font-semibold tracking-tight">
                    {session.workspaceName}
                  </p>
                  <p className="truncate text-xs text-brand-muted">
                    {session.email} · {session.role}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 sm:gap-3">
                <CommandPalette />
                <span className="console-network-chip hidden items-center gap-1.5 sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden="true" />
                  Base Sepolia
                </span>
                <form action={signOutAction}>
                  <Button variant="secondary" type="submit" className="min-h-10 px-3.5">
                    Sign out
                  </Button>
                </form>
              </div>
            </div>
            <div className="border-t border-[#e0e5f2]/70 md:hidden">
              <ConsoleNav variant="bar" />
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
