"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { usePendingApprovals } from "@/features/approvals/approvalsStore";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { NavIcon } from "./NavIcon";
import { DASHBOARD_NAV } from "./nav";

const GROUPS = ["Control", "Commerce", "Workspace"] as const;

/**
 * Reads the live pathname so the active item updates on every client-side navigation.
 * `rail` = grouped vertical list; `bar` = phone row; collapsed rail is icon-only.
 */
export function ConsoleNav({
  variant,
  role = "owner",
  collapsed = false,
}: {
  variant: "rail" | "bar";
  role?: SessionRole;
  collapsed?: boolean;
}) {
  const pathname = usePathname();
  const pendingCount = usePendingApprovals().length;
  const badgeFor = (href: string) => (href === "/approvals" ? pendingCount : 0);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const items = DASHBOARD_NAV.filter((item) => {
    if (item.href === "/approvals") {
      return can(role, WorkspacePermissions.APPROVALS_READ);
    }
    if (item.href === "/preflight") {
      return can(role, WorkspacePermissions.PREFLIGHT_RUN);
    }
    return true;
  });

  if (variant === "bar") {
    return (
      <nav aria-label="Console" className="overflow-x-auto px-2 py-1 [scrollbar-width:none]">
        <ul className="flex items-center gap-0.5">
          {items.map((item) => (
            <li key={item.href} className="shrink-0">
              <NavLink
                item={item}
                active={isActive(item.href)}
                badge={badgeFor(item.href)}
                compact
              />
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  if (collapsed) {
    return (
      <nav aria-label="Console" className="grid gap-1">
        <ul className="grid gap-1">
          {items.map((item) => (
            <li key={item.href}>
              <NavLink
                item={item}
                active={isActive(item.href)}
                badge={badgeFor(item.href)}
                iconOnly
              />
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <nav aria-label="Console" className="grid gap-5">
      {GROUPS.map((group) => {
        const groupItems = items.filter((item) => item.group === group);
        if (groupItems.length === 0) return null;
        return (
          <div key={group}>
            <p className="console-nav-group px-3 pb-1.5">{group}</p>
            <ul className="grid gap-0.5">
              {groupItems.map((item) => (
                <li key={item.href}>
                  <NavLink
                    item={item}
                    active={isActive(item.href)}
                    badge={badgeFor(item.href)}
                  />
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </nav>
  );
}

function NavLink({
  item,
  active,
  badge,
  compact = false,
  iconOnly = false,
}: {
  item: (typeof DASHBOARD_NAV)[number];
  active: boolean;
  badge: number;
  compact?: boolean;
  iconOnly?: boolean;
}) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={iconOnly ? item.label : undefined}
      aria-label={iconOnly ? item.label : undefined}
      className={`console-nav-link flex items-center text-sm ${
        iconOnly
          ? "h-11 w-full justify-center px-0"
          : compact
            ? "h-9 gap-1.5 whitespace-nowrap px-2.5"
            : "min-h-10 gap-2.5 px-3"
      } ${active ? "console-nav-active font-semibold" : "font-medium"}`}
    >
      <span className="relative shrink-0">
        <NavIcon name={item.icon} />
        {iconOnly && badge > 0 ? (
          <span className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-warn" aria-hidden="true" />
        ) : null}
      </span>
      {!iconOnly ? <span className="min-w-0 truncate">{item.label}</span> : null}
      {!iconOnly && badge > 0 ? (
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
