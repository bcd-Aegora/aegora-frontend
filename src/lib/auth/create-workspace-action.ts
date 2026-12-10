"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ApiClient } from "@/lib/api/client";
import { resolveAuthMode } from "./mode";
import { OIDC_AT_COOKIE } from "./oidc/tokens";
import { WORKSPACE_COOKIE, WORKSPACE_COOKIE_OPTIONS } from "./workspace-cookie";

export type CreateWorkspaceResult =
  | { ok: true }
  | { ok: false; message: string };

export async function createWorkspaceAction(
  formData: FormData,
): Promise<CreateWorkspaceResult> {
  if (resolveAuthMode() !== "oidc") {
    return { ok: false, message: "Create workspace needs organization sign-in." };
  }

  const name = String(formData.get("name") ?? "").trim();
  if (!name) {
    return { ok: false, message: "Give the workspace a name." };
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
    const workspace = await api.createWorkspace({ name });
    store.set(WORKSPACE_COOKIE, workspace.id, WORKSPACE_COOKIE_OPTIONS);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Could not create the workspace.";
    return { ok: false, message };
  }

  // Setup step 2: invite the team (optional), then Overview.
  redirect("/welcome");
}
