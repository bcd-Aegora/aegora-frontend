/**
 * Console auth mode (ADR-0012):
 * - oidc  — portable IdP (Auth0); real JWTs; redirect is intentional
 * - demo  — cinematic local UI; HMAC session; not a real credential store
 * - refuse — production misconfig (no OIDC)
 *
 * Dual local UI: non-prod `AEGORA_FORCE_DEMO=1` → demo while OIDC_* stay set.
 */
export type AuthMode = "oidc" | "demo" | "refuse";

const OIDC_KEYS = [
  "OIDC_ISSUER",
  "OIDC_CLIENT_ID",
  "OIDC_CLIENT_SECRET",
  "OIDC_REDIRECT_URI",
] as const;

/** True when `AEGORA_FORCE_DEMO=1` (or true/yes) — local UI work while OIDC stays configured. */
export function isForceDemo(env: NodeJS.ProcessEnv = process.env): boolean {
  const raw = env.AEGORA_FORCE_DEMO?.trim().toLowerCase() ?? "";
  return raw === "1" || raw === "true" || raw === "yes";
}

/** True when portable OIDC console login can run. */
export function isOidcConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return OIDC_KEYS.every((key) => (env[key]?.trim() ?? "").length > 0);
}

/**
 * Demo HMAC mint / role switch — never in production.
 * Allowed when OIDC is unset, or when non-prod `AEGORA_FORCE_DEMO` opts into the local UI.
 */
export function isDemoAuthAllowed(env: NodeJS.ProcessEnv = process.env): boolean {
  if (env.NODE_ENV === "production") return false;
  if (isForceDemo(env)) return true;
  return !isOidcConfigured(env);
}

export function resolveAuthMode(env: NodeJS.ProcessEnv = process.env): AuthMode {
  // Local override first so OIDC credentials can stay in `.env.local` during UI polish.
  if (env.NODE_ENV !== "production" && isForceDemo(env)) return "demo";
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
