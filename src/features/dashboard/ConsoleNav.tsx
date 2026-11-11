"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePendingApprovals } from "@/features/approvals/approvalsStore";
import { NavIcon } from "./NavIcon";
import { DASHBOARD_NAV } from "./nav";

const GROUPS = ["Control", "Commerce", "Workspace"] as const;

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
      <nav aria-label="Console" className="overflow-x-auto px-2 py-1 [scrollbar-width:none]">
        <ul className="flex items-center gap-0.5">
          {DASHBOARD_NAV.map((item) => (
            <li key={item.href} className="shrink-0">
              <NavLink item={item} active={isActive(item.href)} badge={badgeFor(item.href)} compact />
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <nav aria-label="Console" className="grid gap-5">
      {GROUPS.map((group) => (
        <div key={group}>
          <p className="console-nav-group px-3 pb-1.5">{group}</p>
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
  compact = false,
}: {
  item: (typeof DASHBOARD_NAV)[number];
  active: boolean;
  badge: number;
  compact?: boolean;
}) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={`console-nav-link flex items-center text-sm ${
        compact
          ? "h-9 gap-1.5 whitespace-nowrap px-2.5"
          : "min-h-10 gap-2.5 px-3"
      } ${
        active
          ? "console-nav-active font-semibold"
          : "font-medium text-[#2f3f78] hover:text-brand-indigo"
      }`}
    >
      <NavIcon name={item.icon} />
      <span className="min-w-0 truncate">{item.label}</span>
      {badge > 0 ? (
        <span
          className={`grid min-w-5 place-items-center rounded-full px-1.5 text-[0.68rem] font-bold tabular-nums ${
            compact ? "" : "ml-auto"
          } ${active ? "bg-white/20 text-white" : "bg-warn-soft text-warn-ink"}`}
        >
          {badge}
          <span className="sr-only"> waiting</span>
        </span>
      ) : null}
    </Link>
  );
}
