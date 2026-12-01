import { getConsoleSession, type ConsoleSession } from "./console-session";
import { resolveDashboardAccess } from "./resolve-dashboard-access";
import type { Session } from "./types";

/**
 * Session for dashboard call sites that need an active workspace.
 * Prefer `resolveDashboardAccess` when empty membership must be handled.
 */
export async function getSession(): Promise<Session | null> {
  const access = await resolveDashboardAccess();
  if (access.state === "ready") return access.session;
  return null;
}

/** Map a raw console cookie session without membership lookup (tests / narrow helpers). */
export function consoleSessionToSession(session: ConsoleSession | null): Session | null {
  if (!session) return null;
  if (session.kind !== "demo") {
    // OIDC needs membership resolution via `resolveDashboardAccess`.
    return null;
  }
  return {
    kind: "demo",
    userId: session.userId,
    email: session.email,
    workspaceId: session.workspaceId,
    workspaceName: session.workspaceName,
    role: session.role,
  };
}

export type { ConsoleSession };
