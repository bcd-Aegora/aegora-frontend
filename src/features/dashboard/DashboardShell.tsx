import Link from "next/link";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { Button } from "@/components/ui/Button";
import { signOutAction } from "@/lib/auth/actions";
import type { Session } from "@/lib/auth/types";
import { CommandPalette } from "./CommandPalette";
import { ConsoleNav } from "./ConsoleNav";

type Props = {
  session: Session;
  children: React.ReactNode;
};

/**
 * Desktop: a fixed-height rail (brand + navigation) beside a column with a slim top bar.
 * Mobile: one sticky block (brand, sign out, scrolling nav). No hard-coded offsets between
 * the two, so nothing drifts when a bar changes height.
 */
export function DashboardShell({ session, children }: Props) {
  return (
    <div className="console-backdrop min-h-dvh text-ink md:grid md:grid-cols-[15rem_minmax(0,1fr)] lg:grid-cols-[16.5rem_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-brand-indigo focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <aside className="hidden glass !rounded-none !border-y-0 !border-l-0 shadow-[12px_0_40px_-20px_#3a4aa83d] md:sticky md:top-0 md:flex md:h-dvh md:flex-col md:gap-8 md:overflow-y-auto md:px-3 md:py-5">
        <Link href="/overview" aria-label="Aegora overview" className="px-3">
          <BrandWordmark />
        </Link>
        <ConsoleNav variant="rail" />
        <p className="mt-auto px-3 text-xs leading-relaxed text-brand-muted">
          <span className="font-semibold text-brand-indigo">Test network.</span> Base Sepolia only.
          No real funds move in this demo.
        </p>
      </aside>

      <div className="min-w-0">
        <p className="border-b border-warn/25 bg-warn-soft/70 px-4 py-1.5 text-center text-xs text-warn-ink">
          <strong className="font-semibold">Demo session.</strong> Data is illustrative and no
          payment is ever sent.
        </p>

        <div className="sticky top-0 z-30 glass !rounded-none !border-x-0 !border-t-0">
          <div className="flex min-h-14 items-center justify-between gap-3 px-4 sm:px-6 md:px-8">
            <Link href="/overview" aria-label="Aegora overview" className="min-w-0 shrink md:hidden">
              <BrandWordmark />
            </Link>
            <div className="hidden min-w-0 leading-tight md:block">
              <p className="truncate text-sm font-semibold">{session.workspaceName}</p>
              <p className="truncate text-xs text-brand-muted">
                {session.email} ({session.role})
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2 sm:gap-3">
              <CommandPalette />
              <span className="hidden items-center gap-1.5 rounded-full bg-brand-lilac-soft px-2.5 py-1 text-xs font-semibold text-brand-indigo ring-1 ring-inset ring-brand-lilac/60 sm:inline-flex">
                <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden="true" />
                Base Sepolia
              </span>
              <form action={signOutAction}>
                <Button variant="secondary" type="submit" className="min-h-10 px-3">
                  Sign out
                </Button>
              </form>
            </div>
          </div>
          <div className="border-t border-white/60 md:hidden">
            <ConsoleNav variant="bar" />
          </div>
        </div>

        <main id="main" tabIndex={-1} className="px-4 py-6 outline-none sm:px-6 md:px-8 md:pt-8 md:pb-12">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
