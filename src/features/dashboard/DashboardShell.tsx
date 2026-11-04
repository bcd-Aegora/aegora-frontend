import Link from "next/link";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { Button } from "@/components/ui/Button";
import { signOutAction } from "@/lib/auth/actions";
import type { Session } from "@/lib/auth/types";
import { ConsoleNav } from "./ConsoleNav";

type Props = {
  session: Session;
  children: React.ReactNode;
};

export function DashboardShell({ session, children }: Props) {
  return (
    <div className="min-h-dvh bg-[linear-gradient(180deg,var(--brand-pearl),#eef4ff_60%)] text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-brand-indigo focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>
      <div className="border-b border-warn/25 bg-warn-soft/60 px-4 py-1.5 text-center text-xs text-warn-ink">
        <strong className="font-semibold">Demo session.</strong> Data here is illustrative and no
        payment is ever sent.
      </div>
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-brand-indigo/10 bg-white/95 px-3 py-2.5 backdrop-blur-md sm:gap-4 sm:px-5 sm:py-3">
        <Link href="/overview" aria-label="Aegora overview" className="min-w-0 shrink">
          <BrandWordmark />
        </Link>
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <span className="hidden items-center gap-1.5 rounded-full border border-brand-indigo/10 bg-brand-ice px-2.5 py-1 text-xs font-semibold text-brand-indigo lg:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden="true" />
            Base Sepolia · test network
          </span>
          <div className="hidden min-w-0 text-right leading-tight sm:block">
            <p className="truncate text-sm font-semibold text-ink">{session.workspaceName}</p>
            <p className="truncate text-xs text-brand-muted">
              {session.email} · {session.role}
            </p>
          </div>
          <form action={signOutAction} className="shrink-0">
            <Button variant="secondary" type="submit" className="min-h-10 px-3">
              Sign out
            </Button>
          </form>
        </div>
      </header>
      <div className="grid md:min-h-[calc(100dvh-90px)] md:grid-cols-[220px_1fr] lg:grid-cols-[248px_1fr]">
        <aside className="sticky top-[52px] z-20 border-b border-brand-indigo/10 bg-white px-2 py-2 sm:top-[56px] sm:px-3 sm:py-3 md:top-[61px] md:flex md:h-[calc(100dvh-61px)] md:flex-col md:justify-between md:gap-6 md:overflow-y-auto md:border-r md:border-b-0 md:bg-[linear-gradient(180deg,#f7f9ff,#eef3ff)] md:px-3 md:py-5">
          <ConsoleNav />
          <div className="hidden rounded-2xl border border-brand-indigo/10 bg-white/80 p-3.5 md:block">
            <p className="flex items-center gap-2 text-xs font-semibold text-brand-indigo">
              <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden="true" />
              Test network
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-brand-muted">
              Base Sepolia only. No real funds move in this demo.
            </p>
          </div>
        </aside>
        <main
          id="main"
          tabIndex={-1}
          className="min-w-0 px-4 py-5 outline-none sm:px-6 sm:py-6 md:px-8 md:pb-10"
        >
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
