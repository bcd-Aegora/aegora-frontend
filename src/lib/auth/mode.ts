export type AuthMode = "oidc" | "demo" | "refuse";

const OIDC_KEYS = [
  "OIDC_ISSUER",
  "OIDC_CLIENT_ID",
  "OIDC_CLIENT_SECRET",
  "OIDC_REDIRECT_URI",
] as const;

/** True when portable OIDC console login can run. */
export function isOidcConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return OIDC_KEYS.every((key) => (env[key]?.trim() ?? "").length > 0);
}

/** Demo HMAC mint / role switch — never in production, never when OIDC is configured. */
export function isDemoAuthAllowed(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.NODE_ENV !== "production" && !isOidcConfigured(env);
}

export function resolveAuthMode(env: NodeJS.ProcessEnv = process.env): AuthMode {
  if (isOidcConfigured(env)) return "oidc";
  if (isDemoAuthAllowed(env)) return "demo";
  return "refuse";
}

/** Thrown when a demo-only path runs outside demo mode. */
export class DemoAuthNotAllowedError extends Error {
  constructor(message = "Demo authentication is not allowed in this environment") {
    super(message);
    this.name = "DemoAuthNotAllowedError";
  }
}

export function assertDemoAuthAllowed(env: NodeJS.ProcessEnv = process.env): void {
  if (!isDemoAuthAllowed(env)) {
    throw new DemoAuthNotAllowedError();
  }
}
