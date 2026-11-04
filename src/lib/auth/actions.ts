"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { encodeSession, safeNextPath, SESSION_COOKIE } from "./session";
import type { Session } from "./types";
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

function demoSession(email: string, workspaceName: string): Session {
  return {
    userId: "user_demo",
    email: email.trim().toLowerCase(),
    workspaceId: "ws_demo",
    workspaceName,
    role: "owner",
  };
}

export async function signInAction(formData: FormData): Promise<{ error: string } | void> {
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  const next = safeNextPath(String(formData.get("next") || "") || null);
  const error = validateSignIn({ email, password });
  if (error) return { error };
  await writeSession(demoSession(email, "Demo workspace"));
  redirect(next);
}

export async function signUpAction(formData: FormData): Promise<{ error: string } | void> {
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  const workspace = String(formData.get("workspace") || "");
  const next = safeNextPath(String(formData.get("next") || "") || null);
  const error = validateSignUp({ email, password, workspace });
  if (error) return { error };
  await writeSession(demoSession(email, workspace.trim()));
  redirect(next);
}

export async function signOutAction(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}
