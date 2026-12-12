import { can, WorkspacePermissions, type WorkspacePermission } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";

export type NavIconName =
  | "overview"
  | "agents"
  | "policies"
  | "approvals"
  | "services"
  | "transactions"
  | "trust"
  | "provider"
  | "developers"
  | "status"
  | "settings";

export type NavItem = {
  href: string;
  label: string;
  icon: NavIconName;
  /** Group heading in the sidebar. */
  group: "Control" | "Commerce" | "Workspace";
  /** Shown only to roles holding this permission. UX only; the API enforces access. */
  permission?: WorkspacePermission;
};

export const DASHBOARD_NAV: readonly NavItem[] = [
  { href: "/overview", label: "Overview", icon: "overview", group: "Control" },
  { href: "/agents", label: "Agents", icon: "agents", group: "Control", permission: WorkspacePermissions.AGENTS_READ },
  { href: "/policies", label: "Budgets", icon: "policies", group: "Control", permission: WorkspacePermissions.POLICIES_READ },
  { href: "/approvals", label: "Approvals", icon: "approvals", group: "Control", permission: WorkspacePermissions.APPROVALS_READ },
  { href: "/services", label: "Service catalog", icon: "services", group: "Commerce", permission: WorkspacePermissions.PROVIDERS_READ },
  { href: "/transactions", label: "Payments", icon: "transactions", group: "Commerce", permission: WorkspacePermissions.PAYMENTS_READ },
  // Audit maps to approvals:read until the backend defines an audit permission (spec §8).
  { href: "/trust", label: "Audit", icon: "trust", group: "Commerce", permission: WorkspacePermissions.APPROVALS_READ },
  { href: "/developers", label: "Developers", icon: "developers", group: "Workspace", permission: WorkspacePermissions.PREFLIGHT_RUN },
  { href: "/status", label: "System status", icon: "status", group: "Workspace", permission: WorkspacePermissions.CHAIN_SYNC_MANAGE },
  { href: "/settings", label: "Settings", icon: "settings", group: "Workspace" },
];

export function visibleNav(role: SessionRole): NavItem[] {
  return DASHBOARD_NAV.filter((item) => !item.permission || can(role, item.permission));
}

/** Routes kept out of the nav that still need a session: the provider studio (reached from the catalog), setup step 2 (reached after creating a workspace), /workspaces/new (create another workspace) and /verify-email (signed in, email not verified yet). */
const UNLISTED_PROTECTED_HREFS = ["/provider", "/welcome", "/workspaces", "/verify-email"] as const;

/** Protected dashboard path prefixes used at runtime by the proxy. Matcher literals in proxy.ts must stay aligned (nav.test.ts checks this). */
export const DASHBOARD_HREFS: readonly string[] = [
  ...DASHBOARD_NAV.map((item) => item.href),
  ...UNLISTED_PROTECTED_HREFS,
];
