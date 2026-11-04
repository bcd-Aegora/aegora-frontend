"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePendingApprovals } from "@/features/approvals/approvalsStore";
import { NavIcon } from "./NavIcon";
import { DASHBOARD_NAV } from "./nav";

const GROUPS = ["Govern", "Money", "Workspace"] as const;

/**
 * Reads the live pathname so the active item updates on every client-side navigation.
 * (A server layout does not re-render between sibling pages, so it cannot do this.)
 */
export function ConsoleNav() {
  const pathname = usePathname();
  const pendingCount = usePendingApprovals().length;
  const badgeFor = (href: string) => (href === "/approvals" ? pendingCount : 0);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <nav
      aria-label="Console"
      className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 [scrollbar-width:thin] md:mx-0 md:flex-col md:gap-5 md:overflow-visible md:px-0 md:pb-0"
    >
      {/* Mobile: one scrolling row. Desktop: grouped columns. */}
      <ul className="flex gap-1 md:hidden">
        {DASHBOARD_NAV.map((item) => (
          <li key={item.href} className="shrink-0">
            <NavLink item={item} active={isActive(item.href)} badge={badgeFor(item.href)} />
          </li>
        ))}
      </ul>
      {GROUPS.map((group) => (
        <div key={group} className="hidden md:block">
          <p className="px-3 pb-1.5 text-[0.68rem] font-semibold tracking-[0.12em] text-brand-muted uppercase">
            {group}
          </p>
          <ul className="grid gap-0.5">
            {DASHBOARD_NAV.filter((item) => item.group === group).map((item) => (
              <li key={item.href}>
                <NavLink item={item} active={isActive(item.href)} badge={badgeFor(item.href)} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function NavLink({
  item,
  active,
  badge,
}: {
  item: (typeof DASHBOARD_NAV)[number];
  active: boolean;
  badge: number;
}) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`flex min-h-11 items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition md:min-h-10 ${
        active
          ? "bg-brand-ice font-semibold text-brand-indigo shadow-[inset_3px_0_0_var(--brand-indigo)]"
          : "text-brand-muted hover:bg-brand-ice/60 hover:text-brand-indigo"
      }`}
    >
      <NavIcon name={item.icon} />
      {item.label}
      {badge > 0 ? (
        <span className="ml-auto grid min-w-5 place-items-center rounded-full bg-warn px-1.5 text-[0.68rem] font-bold text-white tabular-nums">
          {badge}
          <span className="sr-only"> waiting</span>
        </span>
      ) : null}
    </Link>
  );
}
