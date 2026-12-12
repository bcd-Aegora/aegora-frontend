import { cookies } from "next/headers";
import { ApiClient } from "@/lib/api/client";
import { getConsoleSession } from "./console-session";
import { dashboardAccessFromAccount, type DashboardAccess } from "./dashboard-access-from-account";
import { resolveAuthMode } from "./mode";
import { OIDC_AT_COOKIE } from "./oidc/tokens";
import { WORKSPACE_COOKIE } from "./workspace-cookie";
import { classifyWorkspaceLookupFailure } from "./workspace-lookup-failure";

export type { DashboardAccess } from "./dashboard-access-from-account";

/**
 * Resolve console access for dashboard routes.
 * Demo sessions stay HMAC-local. OIDC asks the API (`GET /v1/me`) for live email
 * verification and memberships, so verifying an email takes effect without signing in again.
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
    const me = await api.getMe();
    return dashboardAccessFromAccount(me, {
      userId: consoleSession.userId,
      sessionEmail: consoleSession.email,
      preferredWorkspaceId: store.get(WORKSPACE_COOKIE)?.value?.trim() || undefined,
    });
  } catch (error) {
    // Includes 503 IDENTITY_PROVIDER_UNAVAILABLE: an IdP outage is not "unverified".
    return { state: classifyWorkspaceLookupFailure(error) };
  }
}
