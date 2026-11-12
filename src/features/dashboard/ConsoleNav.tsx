"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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
      <BarNav>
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
      </BarNav>
    );
  }

  return (
    <RailNav
      items={items}
      collapsed={collapsed}
      isActive={isActive}
      badgeFor={badgeFor}
    />
  );
}

/**
 * Phone / small-tablet navigation: a row that scrolls sideways. It keeps the current page in view
 * (otherwise landing on a late item leaves it offscreen) and fades its edges to show there is more.
 */
function BarNav({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const nav = ref.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !current) return;
    // Scroll the row itself, never the page.
    const target = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
    nav.scrollLeft = Math.max(0, target);
  }, [pathname]);

  return (
    <nav
      ref={ref}
      aria-label="Console"
      className="overflow-x-auto px-2 py-1 [mask-image:linear-gradient(to_right,transparent,#000_12px,#000_calc(100%-28px),transparent)] [scrollbar-width:none]"
    >
      <ul className="flex items-center gap-0.5">{children}</ul>
    </nav>
  );
}

type NavItem = (typeof DASHBOARD_NAV)[number];
type Tip = { label: string; top: number; left: number };

/**
 * One stable DOM for both rail states: icons never move, labels clip + fade,
 * group headings melt into hairlines. Collapsed items get a flyout tooltip.
 * The tooltip is `position: fixed` because the rail clips overflow.
 */
function RailNav({
  items,
  collapsed,
  isActive,
  badgeFor,
}: {
  items: NavItem[];
  collapsed: boolean;
  isActive: (href: string) => boolean;
  badgeFor: (href: string) => number;
}) {
  const [tip, setTip] = useState<Tip | null>(null);
  const [prevCollapsed, setPrevCollapsed] = useState(collapsed);
  if (prevCollapsed !== collapsed) {
    setPrevCollapsed(collapsed);
    setTip(null);
  }

  const showTip = (label: string, el: HTMLElement) => {
    if (!collapsed) return;
    const r = el.getBoundingClientRect();
    setTip({ label, top: r.top + r.height / 2, left: r.right + 14 });
  };
  const hideTip = () => setTip(null);

  return (
    <nav aria-label="Console" className="console-rail-nav">
      {GROUPS.map((group) => {
        const groupItems = items.filter((item) => item.group === group);
        if (groupItems.length === 0) return null;
        return (
          <div key={group} className="console-nav-section">
            <p className="console-nav-group" aria-hidden={collapsed || undefined}>
              <span className="console-nav-group-text">{group}</span>
            </p>
            <ul className="console-nav-list">
              {groupItems.map((item) => {
                const active = isActive(item.href);
                const badge = badgeFor(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`console-nav-link console-nav-link--rail ${
                        active ? "console-nav-active" : ""
                      }`}
                      onMouseEnter={(e) => showTip(item.label, e.currentTarget)}
                      onMouseLeave={hideTip}
                      onFocus={(e) => showTip(item.label, e.currentTarget)}
                      onBlur={hideTip}
                    >
                      <span className="console-nav-icon">
                        <NavIcon name={item.icon} />
                        {badge > 0 ? (
                          <span className="console-nav-dot" aria-hidden="true" />
                        ) : null}
                      </span>
                      <span className="console-nav-label">{item.label}</span>
                      {badge > 0 ? (
                        <span className="console-nav-count">
                          {badge}
                          <span className="sr-only"> waiting</span>
                        </span>
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
      {collapsed && tip ? (
        <span
          className="console-rail-tip"
          style={{ top: tip.top, left: tip.left }}
          aria-hidden="true"
        >
          {tip.label}
        </span>
      ) : null}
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
  item: NavItem;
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
            ? "h-11 gap-1.5 whitespace-nowrap px-3"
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
