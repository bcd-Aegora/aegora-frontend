import type { AuthMode } from "./mode";

export type ForwardAuthorization =
  | { type: "bearer"; token: string }
  | { type: "unauthenticated" }
  | { type: "misconfigured" };

/**
 * Resolve the upstream Authorization credential for the console BFF.
 * Never uses a shared human AEGORA_API_TOKEN.
 */
export function resolveForwardAuthorization(args: {
  mode: AuthMode;
  oidcAccessToken: string | undefined;
  demoUserId: string | undefined;
}): ForwardAuthorization {
  if (args.mode === "refuse") {
    return { type: "misconfigured" };
  }
  if (args.mode === "oidc") {
    const token = args.oidcAccessToken?.trim() ?? "";
    if (!token) return { type: "unauthenticated" };
    return { type: "bearer", token };
  }
  // demo
  const userId = args.demoUserId?.trim() ?? "";
  if (!userId) return { type: "unauthenticated" };
  return { type: "bearer", token: `dev:${userId}` };
}
