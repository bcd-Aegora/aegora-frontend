import { getConsoleSession, type ConsoleSession } from "./console-session";
import type { Session } from "./types";

/**
 * Session for dashboard call sites.
 * OIDC: conservative UI role + empty workspace until memberships (slice C).
 */
export async function getSession(): Promise<Session | null> {
  return consoleSessionToSession(await getConsoleSession());
}

export function consoleSessionToSession(session: ConsoleSession | null): Session | null {
  if (!session) return null;
  if (session.kind === "demo") {
    return {
      kind: "demo",
      userId: session.userId,
      email: session.email,
      workspaceId: session.workspaceId,
      workspaceName: session.workspaceName,
      role: session.role,
    };
  }
  return {
    kind: "oidc",
    userId: session.userId,
    email: session.email,
    // Until memberships (slice C), local smoke uses the demo workspace id.
    workspaceId: session.workspaceId ?? "ws_demo",
    workspaceName: session.workspaceName ?? "Demo workspace",
    // Narrowest Matrix A UX mirror until memberships land — API still decides.
    role: "reviewer",
  };
}

export type { ConsoleSession };
