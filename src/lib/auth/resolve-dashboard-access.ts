import { cookies } from "next/headers";
import { ApiClient } from "@/lib/api/client";
import type { ApiWorkspaceSummary } from "@/lib/api/types";
import { getConsoleSession } from "./console-session";
import { mapWorkspaceRole } from "./map-workspace-role";
import { resolveAuthMode } from "./mode";
import { OIDC_AT_COOKIE } from "./oidc/tokens";
import { accessTokenHasEmailClaim } from "./oidc/token-exchange";
import type { Session } from "./types";
import { WORKSPACE_COOKIE } from "./workspace-cookie";
import { classifyWorkspaceLookupFailure } from "./workspace-lookup-failure";

export type DashboardAccess =
  | { state: "signed_out" }
  | { state: "empty"; userId: string; email: string; emailClaim: boolean }
  /** Memberships could not be loaded (rate limit, outage, misconfiguration). Not the same as none. */
  | { state: "unavailable" }
  | { state: "ready"; session: Session; workspaces: ApiWorkspaceSummary[] };

/**
 * Resolve console access for dashboard routes.
 * Demo sessions stay HMAC-local. OIDC loads memberships from the API.
 */
export async function resolveDashboardAccess(): Promise<DashboardAccess> {
  const consoleSession = await getConsoleSession();
  if (!consoleSession) return { state: "signed_out" };

  if (consoleSession.kind === "demo") {
    return {
      state: "ready",
      session: {
        kind: "demo",
        userId: consoleSession.userId,
        email: consoleSession.email,
        workspaceId: consoleSession.workspaceId,
        workspaceName: consoleSession.workspaceName,
        role: consoleSession.role,
      },
      workspaces: [],
    };
  }

  const mode = resolveAuthMode();
  if (mode !== "oidc") return { state: "signed_out" };

  const store = await cookies();
  const accessToken = store.get(OIDC_AT_COOKIE)?.value?.trim();
  if (!accessToken) return { state: "signed_out" };

  const emailClaim = accessTokenHasEmailClaim(accessToken);
  const empty = {
    state: "empty" as const,
    userId: consoleSession.userId,
    email: consoleSession.email,
    emailClaim,
  };

  const apiBase = (
    process.env.AEGORA_API_BASE_URL ??
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    ""
  ).replace(/\/$/, "");
  if (!apiBase) return { state: "unavailable" };

  try {
    const api = new ApiClient({
      baseUrl: apiBase,
      token: accessToken,
      workspaceId: "pending",
    });
    const workspaces = await api.listMyWorkspaces();
    if (workspaces.length === 0) return empty;

    const preferred = store.get(WORKSPACE_COOKIE)?.value?.trim();
    const chosen =
      (preferred ? workspaces.find((row) => row.id === preferred) : undefined) ?? workspaces[0];
    const role = mapWorkspaceRole(chosen.role);
    if (!role) return empty;

    return {
      state: "ready",
      session: {
        kind: "oidc",
        userId: consoleSession.userId,
        email: consoleSession.email,
        workspaceId: chosen.id,
        workspaceName: chosen.name,
        role,
        emailClaim,
      },
      workspaces,
    };
  } catch (error) {
    return { state: classifyWorkspaceLookupFailure(error) };
  }
}
