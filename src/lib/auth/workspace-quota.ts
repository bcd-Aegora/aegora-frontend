import { cookies } from "next/headers";
import { ApiClient } from "@/lib/api/client";
import type { WorkspaceQuota } from "@/features/onboarding/workspaceQuota";
import { OIDC_AT_COOKIE } from "./oidc/tokens";

/**
 * The signed-in person's workspace count and limit, read on the server.
 * Null when it cannot be read: the page still lets them try, and the API enforces the limit.
 */
export async function loadWorkspaceQuota(): Promise<WorkspaceQuota | null> {
  const store = await cookies();
  const accessToken = store.get(OIDC_AT_COOKIE)?.value?.trim();
  const apiBase = (process.env.AEGORA_API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(/\/$/, "");
  if (!accessToken || !apiBase) return null;
  try {
    const api = new ApiClient({ baseUrl: apiBase, token: accessToken, workspaceId: "pending" });
    return await api.getWorkspaceQuota();
  } catch {
    return null;
  }
}
