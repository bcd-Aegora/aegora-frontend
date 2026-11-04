import Link from "next/link";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { Button } from "@/components/ui/Button";
import { signOutAction } from "@/lib/auth/actions";
import type { Session } from "@/lib/auth/types";
import { DASHBOARD_NAV } from "./nav";

type Props = {
  session: Session;
  pathname: string;
  children: React.ReactNode;
};

export function DashboardShell({ session, pathname, children }: Props) {
  return (
    <div className="min-h-dvh bg-brand-pearl text-ink">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-brand-indigo/10 bg-white/95 px-3 py-2.5 backdrop-blur-md sm:gap-4 sm:px-5 sm:py-3">
        <Link href="/overview" aria-label="Aegora overview" className="min-w-0 shrink">
          <BrandWordmark />
        </Link>
        <p className="hidden truncate text-sm text-brand-muted sm:block sm:max-w-[40%] md:max-w-none">
          {session.workspaceName}
        </p>
        <form action={signOutAction} className="shrink-0">
          <Button variant="ghost" type="submit" className="px-2 text-sm sm:px-3">
            Sign out
          </Button>
        </form>
      </header>
      <div className="grid md:min-h-[calc(100dvh-56px)] md:grid-cols-[200px_1fr] lg:grid-cols-[220px_1fr]">
        <aside
          className="sticky top-[52px] z-20 border-b border-brand-indigo/10 bg-white px-2 py-2 sm:top-[56px] sm:px-3 sm:py-3 md:static md:border-b-0 md:border-r md:py-4"
          aria-label="Console"
        >
          <nav className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 [scrollbar-width:thin] md:mx-0 md:flex-col md:overflow-visible md:px-0 md:pb-0">
            {DASHBOARD_NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    active
                      ? "shrink-0 rounded-lg bg-brand-ice px-3 py-2 text-sm font-semibold text-brand-indigo md:py-2.5"
                      : "shrink-0 rounded-lg px-3 py-2 text-sm text-brand-muted hover:bg-brand-ice/60 md:py-2.5"
                  }
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <main className="min-w-0 px-4 py-4 sm:px-6 sm:py-5 md:px-7 md:pb-8">{children}</main>
      </div>
    </div>
  );
}
