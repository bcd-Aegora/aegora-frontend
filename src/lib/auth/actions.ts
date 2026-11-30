"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { DEMO_LOGIN, DEMO_ROLE_PROFILES, isSessionRole } from "./demo";
import { encodeSession, safeNextPath, SESSION_COOKIE, decodeSession } from "./session";
import type { Session, SessionRole } from "./types";
import { validateSignIn, validateSignUp } from "./validation";

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
};

async function writeSession(session: Session) {
  const store = await cookies();
  store.set(SESSION_COOKIE, encodeSession(session), COOKIE_OPTIONS);
}

function demoSession(
  role: SessionRole,
  workspaceName: string,
  workspaceId = "ws_demo",
): Session {
  const profile = DEMO_ROLE_PROFILES[role];
  return {
    userId: profile.userId,
    email: profile.email,
    workspaceId,
    workspaceName,
    role,
  };
}

export async function signInAction(formData: FormData): Promise<{ error: string } | void> {
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  const next = safeNextPath(String(formData.get("next") || "") || null);
  const error = validateSignIn({ email, password });
  if (error) return { error };
  await writeSession(demoSession("owner", "Demo workspace"));
  redirect(next);
}

/** One-click demo session — skips typing credentials. */
export async function enterDemoAction(formData: FormData): Promise<void> {
  const next = safeNextPath(String(formData.get("next") || "") || null);
  await writeSession(demoSession("owner", DEMO_LOGIN.workspaceName));
  redirect(next);
}

export async function signUpAction(formData: FormData): Promise<{ error: string } | void> {
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  const workspace = String(formData.get("workspace") || "");
  const next = safeNextPath(String(formData.get("next") || "") || null);
  const error = validateSignUp({ email, password, workspace });
  if (error) return { error };
  await writeSession(demoSession("owner", workspace.trim()));
  redirect(next);
}

export async function signOutAction(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login?signedOut=1");
}

/** Local Matrix A demo: switch console role + matching backend subject. */
export async function switchDemoRoleAction(formData: FormData): Promise<void> {
  const roleRaw = String(formData.get("role") || "");
  if (!isSessionRole(roleRaw)) {
    throw new Error("Unknown demo role.");
  }

  const store = await cookies();
  const current = decodeSession(store.get(SESSION_COOKIE)?.value);
  if (!current) {
    redirect("/login");
  }

  await writeSession(
    demoSession(roleRaw, current.workspaceName, current.workspaceId),
  );
  revalidatePath("/", "layout");
  revalidatePath("/overview", "layout");
}
