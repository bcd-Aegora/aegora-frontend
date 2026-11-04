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
    <div className="min-h-screen bg-brand-pearl text-ink">
      <header className="flex items-center justify-between gap-4 border-b border-brand-indigo/10 bg-white px-5 py-3.5">
        <Link href="/overview" aria-label="Aegora overview">
          <BrandWordmark />
        </Link>
        <p className="text-[0.92rem] text-brand-muted">{session.workspaceName}</p>
        <form action={signOutAction}>
          <Button variant="ghost" type="submit">
            Sign out
          </Button>
        </form>
      </header>
      <div className="grid min-h-[calc(100vh-64px)] md:grid-cols-[220px_1fr]">
        <aside className="border-b border-brand-indigo/10 bg-white px-3 py-4 md:border-b-0 md:border-r" aria-label="Console">
          <nav className="flex gap-1 overflow-x-auto md:flex-col">
            {DASHBOARD_NAV.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={
                    active
                      ? "rounded-lg bg-brand-ice px-3 py-2.5 font-semibold text-brand-indigo"
                      : "rounded-lg px-3 py-2.5 text-brand-muted hover:bg-brand-ice/60"
                  }
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </aside>
        <main className="px-6 py-6 md:px-7 md:pb-10">{children}</main>
      </div>
    </div>
  );
}
