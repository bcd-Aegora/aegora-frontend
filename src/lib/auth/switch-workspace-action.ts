"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ApiClient } from "@/lib/api/client";
import { resolveAuthMode } from "./mode";
import { OIDC_AT_COOKIE } from "./oidc/tokens";
import { WORKSPACE_COOKIE, WORKSPACE_COOKIE_OPTIONS } from "./workspace-cookie";

export type SwitchWorkspaceResult =
  | { ok: true }
  | { ok: false; message: string };

/**
 * Set the active workspace cookie after verifying the caller is a member.
 */
export async function switchWorkspaceAction(
  workspaceId: string,
): Promise<SwitchWorkspaceResult> {
  if (resolveAuthMode() !== "oidc") {
    return { ok: false, message: "Switch workspace needs organization sign-in." };
  }

  const id = workspaceId.trim();
  if (!id) {
    return { ok: false, message: "Pick a workspace." };
  }

  const store = await cookies();
  const accessToken = store.get(OIDC_AT_COOKIE)?.value?.trim();
  if (!accessToken) {
    return { ok: false, message: "Your session expired. Sign in again." };
  }

  const apiBase = (
    process.env.AEGORA_API_BASE_URL ??
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    ""
  ).replace(/\/$/, "");
  if (!apiBase) {
    return { ok: false, message: "The API is not configured." };
  }

  try {
    const api = new ApiClient({
      baseUrl: apiBase,
      token: accessToken,
      workspaceId: "pending",
    });
    const workspaces = await api.listMyWorkspaces();
    const match = workspaces.find((row) => row.id === id);
    if (!match) {
      return { ok: false, message: "That workspace is not available on your account." };
    }
    store.set(WORKSPACE_COOKIE, match.id, WORKSPACE_COOKIE_OPTIONS);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not switch workspace.";
    return { ok: false, message };
  }

  redirect("/overview");
}
