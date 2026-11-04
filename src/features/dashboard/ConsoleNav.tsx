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
 *
 * `rail` = grouped vertical list for the desktop sidebar.
 * `bar`  = one scrolling row for phones.
 */
export function ConsoleNav({ variant }: { variant: "rail" | "bar" }) {
  const pathname = usePathname();
  const pendingCount = usePendingApprovals().length;
  const badgeFor = (href: string) => (href === "/approvals" ? pendingCount : 0);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  if (variant === "bar") {
    return (
      <nav aria-label="Console" className="overflow-x-auto px-2 py-1.5 [scrollbar-width:none]">
        <ul className="flex gap-1">
          {DASHBOARD_NAV.map((item) => (
            <li key={item.href} className="shrink-0">
              <NavLink item={item} active={isActive(item.href)} badge={badgeFor(item.href)} />
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <nav aria-label="Console" className="grid gap-6">
      {GROUPS.map((group) => (
        <div key={group}>
          <p className="px-3 pb-1.5 text-xs font-semibold tracking-wide text-brand-muted/80 uppercase">{group}</p>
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
      className={`flex min-h-10 items-center gap-2.5 rounded-xl px-3 text-sm transition duration-200 ease-[var(--ease)] ${
        active
          ? "glass-strong font-semibold text-brand-indigo ring-1 ring-brand-lilac/40"
          : "text-brand-muted hover:bg-white/70 hover:text-brand-indigo"
      }`}
    >
      <NavIcon name={item.icon} />
      {item.label}
      {badge > 0 ? (
        <span className="ml-auto grid min-w-5 place-items-center rounded-full bg-warn-soft px-1.5 text-xs font-bold text-warn-ink tabular-nums">
          {badge}
          <span className="sr-only"> waiting</span>
        </span>
      ) : null}
    </Link>
  );
}
