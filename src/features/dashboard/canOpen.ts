import { can, WorkspacePermissions as P, type WorkspacePermission } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";

function permissionFor(href: string): WorkspacePermission | null {
  const path = href.split("?")[0];
  if (path === "/approvals") return P.APPROVALS_READ;
  if (path === "/agents" || path.startsWith("/agents/")) return P.AGENTS_READ;
  if (path === "/policies") return P.POLICIES_READ;
  if (path === "/services" || path.startsWith("/services/")) return P.PROVIDERS_READ;
  if (path === "/transactions") return P.PAYMENTS_READ;
  if (path === "/developers") return P.PREFLIGHT_RUN;
  return null;
}

/** UX only: whether to render a link to `href` for this role. The backend is authoritative. Unknown routes are not linked. */
export function canOpen(role: SessionRole, href: string): boolean {
  const permission = permissionFor(href);
  return permission !== null && can(role, permission);
}
