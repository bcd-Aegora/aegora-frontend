import type { Session, SessionRole } from "./types";
import { isSessionRole } from "./demo";

/** Demo stub cookie — HMAC-signed; not a substitute for OIDC (ADR-0012). */
export const SESSION_COOKIE = "aegora_session";

/** Where sign-in lands when no safe destination was asked for. */
export const DEFAULT_NEXT = "/overview";

/** Documented local-only fallback when SESSION_SECRET is unset outside production. */
export const DEV_SESSION_SECRET_FALLBACK =
  "aegora-local-demo-session-secret-not-for-production";

/** Shown when the server cannot sign a session cookie. */
export const SESSION_CONFIG_ERROR =
  "This demo session could not be created. Set SESSION_SECRET on the server and try again.";

/** Shown when demo mint is attempted outside demo mode. */
export const AUTH_MODE_ERROR =
  "Demo sign-in is not available here. Use SSO, or configure OIDC on this server.";

/** Shown when the OIDC login round-trip fails. */
export const OIDC_LOGIN_ERROR =
  "Sign-in with your identity provider did not complete. Try again.";

/** The sign-in page's message for `?error=…`. Only known codes say anything. */
export function sessionFailureMessage(code: unknown): string | null {
  if (code === "session") return SESSION_CONFIG_ERROR;
  if (code === "auth_mode") return AUTH_MODE_ERROR;
  if (code === "oidc") return OIDC_LOGIN_ERROR;
  return null;
}

export class SessionSecretError extends Error {
  constructor(message = "SESSION_SECRET is required in production") {
    super(message);
    this.name = "SessionSecretError";
  }
}

function utf8Encode(text: string): Uint8Array {
  return new TextEncoder().encode(text);
}

function utf8Decode(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

/** Base64url without Node `Buffer` — safe for Edge middleware and Node. */
function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]!);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(base64url: string): Uint8Array {
  let base64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  const remainder = base64.length % 4;
  if (remainder) {
    base64 += "=".repeat(4 - remainder);
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i]! ^ b[i]!;
  }
  return diff === 0;
}

/**
 * Only same-site app paths may be used as a post-login redirect target. Browsers treat a
 * backslash like a slash, so "/\evil.com" would otherwise become "//evil.com". Requiring the
 * second character to be a letter or digit rules out "//", "/\\", "/%2f", "/." and similar tricks.
 */
export function safeNextPath(raw: string | null | undefined): string {
  if (!raw) return DEFAULT_NEXT;
  if (!/^\/[A-Za-z0-9]/.test(raw)) return DEFAULT_NEXT;
  if (/[\\\u0000-\u001f\u007f]/.test(raw)) return DEFAULT_NEXT;
  if (raw.includes("://")) return DEFAULT_NEXT;
  return raw;
}

/** Resolve the HMAC secret. Production fails closed when unset. */
export function resolveSessionSecret(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const configured = env.SESSION_SECRET?.trim() ?? "";
  if (configured.length > 0) return configured;
  if (env.NODE_ENV === "production") {
    throw new SessionSecretError();
  }
  return DEV_SESSION_SECRET_FALLBACK;
}

async function hmacSha256(secret: string, payload: Uint8Array): Promise<Uint8Array> {
  // Copy into a fresh ArrayBuffer-backed view so TypeScript accepts BufferSource under DOM libs.
  const secretBytes = new Uint8Array(utf8Encode(secret));
  const payloadBytes = new Uint8Array(payload);
  const key = await crypto.subtle.importKey(
    "raw",
    secretBytes,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, payloadBytes);
  return new Uint8Array(signature);
}

function parseSessionPayload(json: string): Session | null {
  try {
    const parsed = JSON.parse(json) as Partial<Session>;
    if (
      typeof parsed.userId !== "string" ||
      typeof parsed.email !== "string" ||
      typeof parsed.workspaceId !== "string" ||
      typeof parsed.workspaceName !== "string" ||
      typeof parsed.role !== "string" ||
      !isSessionRole(parsed.role)
    ) {
      return null;
    }
    // Cookie payloads minted before `kind` existed are demo sessions.
    const kind = parsed.kind === "oidc" ? "oidc" : "demo";
    return {
      kind,
      userId: parsed.userId,
      email: parsed.email,
      workspaceId: parsed.workspaceId,
      workspaceName: parsed.workspaceName,
      role: parsed.role as SessionRole,
    };
  } catch {
    return null;
  }
}

/** Cookie value: `base64url(payload).base64url(hmac)`. */
export async function encodeSession(
  session: Session,
  env: NodeJS.ProcessEnv = process.env,
): Promise<string> {
  const secret = resolveSessionSecret(env);
  const payload = utf8Encode(JSON.stringify(session));
  const signature = await hmacSha256(secret, payload);
  return `${bytesToBase64Url(payload)}.${bytesToBase64Url(signature)}`;
}

export async function decodeSession(
  raw: string | undefined,
  env: NodeJS.ProcessEnv = process.env,
): Promise<Session | null> {
  if (!raw) return null;
  const dot = raw.indexOf(".");
  // Legacy unsigned cookies (no signature segment) fail closed.
  if (dot <= 0 || dot === raw.length - 1) return null;

  let secret: string;
  try {
    secret = resolveSessionSecret(env);
  } catch {
    return null;
  }

  try {
    const payloadPart = raw.slice(0, dot);
    const signaturePart = raw.slice(dot + 1);
    const payload = base64UrlToBytes(payloadPart);
    const provided = base64UrlToBytes(signaturePart);
    const expected = await hmacSha256(secret, payload);
    if (!timingSafeEqual(provided, expected)) return null;
    return parseSessionPayload(utf8Decode(payload));
  } catch {
    return null;
  }
}
