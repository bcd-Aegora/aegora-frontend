"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { DEMO_LOGIN, DEMO_ROLE_PROFILES, isSessionRole } from "./demo";
import {
  assertDemoAuthAllowed,
  DemoAuthNotAllowedError,
} from "./mode";
import {
  encodeSession,
  safeNextPath,
  SESSION_COOKIE,
  decodeSession,
  SESSION_CONFIG_ERROR,
  AUTH_MODE_ERROR,
  SessionSecretError,
  resolveSessionSecret,
} from "./session";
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
  const value = await encodeSession(session);
  store.set(SESSION_COOKIE, value, COOKIE_OPTIONS);
}

function demoSession(
  role: SessionRole,
  workspaceName: string,
  workspaceId = "ws_demo",
): Session {
  const profile = DEMO_ROLE_PROFILES[role];
  return {
    kind: "demo",
    userId: profile.userId,
    email: profile.email,
    workspaceId,
    workspaceName,
    role,
  };
}

export async function signInAction(formData: FormData): Promise<{ error: string } | void> {
  try {
    assertDemoAuthAllowed();
  } catch (cause) {
    if (cause instanceof DemoAuthNotAllowedError) return { error: AUTH_MODE_ERROR };
    throw cause;
  }
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  const next = safeNextPath(String(formData.get("next") || "") || null);
  const error = validateSignIn({ email, password });
  if (error) return { error };
  try {
    await writeSession(demoSession("owner", "Demo workspace"));
  } catch (cause) {
    if (cause instanceof SessionSecretError) return { error: SESSION_CONFIG_ERROR };
    throw cause;
  }
  redirect(next);
}

/** One-click demo session — skips typing credentials. */
export async function enterDemoAction(formData: FormData): Promise<{ error: string } | void> {
  try {
    assertDemoAuthAllowed();
  } catch (cause) {
    if (cause instanceof DemoAuthNotAllowedError) return { error: AUTH_MODE_ERROR };
    throw cause;
  }
  const next = safeNextPath(String(formData.get("next") || "") || null);
  try {
    await writeSession(demoSession("owner", DEMO_LOGIN.workspaceName));
  } catch (cause) {
    if (cause instanceof SessionSecretError) return { error: SESSION_CONFIG_ERROR };
    throw cause;
  }
  redirect(next);
}

/**
 * The demo button as a plain form post, used before the page's script is ready. A form action
 * cannot hand an error back, so a failure is carried to the sign-in page in its address.
 */
export async function enterDemoFormAction(formData: FormData): Promise<void> {
  const result = await enterDemoAction(formData);
  if (result?.error) {
    const next = safeNextPath(String(formData.get("next") || "") || null);
    const code = result.error === AUTH_MODE_ERROR ? "auth_mode" : "session";
    redirect(`/login?error=${code}&next=${encodeURIComponent(next)}`);
  }
}

export async function signUpAction(formData: FormData): Promise<{ error: string } | void> {
  try {
    assertDemoAuthAllowed();
  } catch (cause) {
    if (cause instanceof DemoAuthNotAllowedError) return { error: AUTH_MODE_ERROR };
    throw cause;
  }
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  const workspace = String(formData.get("workspace") || "");
  const next = safeNextPath(String(formData.get("next") || "") || null);
  const error = validateSignUp({ email, password, workspace });
  if (error) return { error };
  try {
    await writeSession(demoSession("owner", workspace.trim()));
  } catch (cause) {
    if (cause instanceof SessionSecretError) return { error: SESSION_CONFIG_ERROR };
    throw cause;
  }
  redirect(next);
}

export async function signOutAction(): Promise<void> {
  // Always go through /auth/logout so OIDC mode can clear the IdP SSO session too.
  // Local-only clears left Auth0 logged in, so Continue silently signed the visitor back in.
  redirect("/auth/logout");
}

/** Local Matrix A demo: switch console role + matching backend subject. */
export async function switchDemoRoleAction(formData: FormData): Promise<void> {
  try {
    assertDemoAuthAllowed();
  } catch (cause) {
    if (cause instanceof DemoAuthNotAllowedError) {
      redirect("/login?error=auth_mode");
    }
    throw cause;
  }
  const roleRaw = String(formData.get("role") || "");
  if (!isSessionRole(roleRaw)) {
    throw new Error("Unknown demo role.");
  }

  // Checked first: without a usable secret every cookie reads as signed out, with no explanation.
  try {
    resolveSessionSecret();
  } catch (cause) {
    if (cause instanceof SessionSecretError) redirect("/login?error=session");
    throw cause;
  }

  const store = await cookies();
  const current = await decodeSession(store.get(SESSION_COOKIE)?.value);
  if (!current) {
    redirect("/login");
  }

  await writeSession(demoSession(roleRaw, current.workspaceName, current.workspaceId));
  revalidatePath("/", "layout");
  revalidatePath("/overview", "layout");
}
