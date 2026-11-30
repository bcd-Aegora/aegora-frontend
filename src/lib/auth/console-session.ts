import { cookies } from "next/headers";
import { resolveAuthMode } from "./mode";
import { decodeOidcMeta, OIDC_AT_COOKIE, OIDC_META_COOKIE } from "./oidc/tokens";
import { decodeSession, SESSION_COOKIE } from "./session";
import type { SessionRole } from "./types";

export type ConsoleSession =
  | {
      kind: "demo";
      userId: string;
      email: string;
      workspaceId: string;
      workspaceName: string;
      role: SessionRole;
    }
  | {
      kind: "oidc";
      userId: string;
      email: string;
      workspaceId: string | null;
      workspaceName: string | null;
      role: null;
    };

/** Unified signed-in state for dashboard layout and shell. */
export async function getConsoleSession(): Promise<ConsoleSession | null> {
  const mode = resolveAuthMode();
  const store = await cookies();

  if (mode === "oidc") {
    const access = store.get(OIDC_AT_COOKIE)?.value?.trim();
    if (!access) return null;
    const meta = await decodeOidcMeta(store.get(OIDC_META_COOKIE)?.value);
    if (!meta) return null;
    return {
      kind: "oidc",
      userId: meta.sub,
      email: meta.email ?? meta.sub,
      workspaceId: null,
      workspaceName: null,
      role: null,
    };
  }

  if (mode === "demo") {
    const demo = await decodeSession(store.get(SESSION_COOKIE)?.value);
    if (!demo) return null;
    return {
      kind: "demo",
      userId: demo.userId,
      email: demo.email,
      workspaceId: demo.workspaceId,
      workspaceName: demo.workspaceName,
      role: demo.role,
    };
  }

  return null;
}
