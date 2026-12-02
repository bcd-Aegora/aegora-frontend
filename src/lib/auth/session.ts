import type { Session, SessionRole } from "./types";
import { isSessionRole } from "./demo";

/** Demo stub cookie — HMAC-signed; not a substitute for OIDC (ADR-0012). */
export const SESSION_COOKIE = "aegora_session";

/** Where sign-in lands when no safe destination was asked for. */
export const DEFAULT_NEXT = "/overview";

/** Documented local-only fallback when SESSION_SECRET is unset outside production. */
export const DEV_SESSION_SECRET_FALLBACK =
  "aegora-local-demo-session-secret-not-for-production";

/** A placeholder older copies of `.env.example` shipped. It is public, so production refuses it. */
export const EXAMPLE_SESSION_SECRET = "replace-me-with-a-long-random-string";

export const MIN_SESSION_SECRET_LENGTH = 32;

/** How long a signed session is accepted, even if someone kept a copy of the cookie. */
export const SESSION_LIFETIME_MS = 12 * 60 * 60 * 1000;

/** Shown when the server cannot sign a session cookie. */
export const SESSION_CONFIG_ERROR =
  "This demo session could not be created. Set SESSION_SECRET on the server to a private value of at least 32 characters, then try again.";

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
  constructor(message = "Production needs a private SESSION_SECRET of at least 32 characters") {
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

/** Resolve the HMAC secret. Production fails closed when it is unset, public or too short. */
export function resolveSessionSecret(
  env: NodeJS.ProcessEnv = process.env,
): string {
  const configured = env.SESSION_SECRET?.trim() ?? "";
  if (env.NODE_ENV !== "production") return configured || DEV_SESSION_SECRET_FALLBACK;
  const isPublic = configured === DEV_SESSION_SECRET_FALLBACK || configured === EXAMPLE_SESSION_SECRET;
  if (isPublic || configured.length < MIN_SESSION_SECRET_LENGTH) {
    throw new SessionSecretError();
  }
  return configured;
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

function parseSessionPayload(json: string, nowMs: number): Session | null {
  try {
    const parsed = JSON.parse(json) as Partial<Session> & { expiresAt?: unknown };
    if (
      typeof parsed.expiresAt !== "number" ||
      !(nowMs < parsed.expiresAt) ||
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

/** Cookie value: `base64url(payload).base64url(hmac)`. The signed payload carries its expiry. */
export async function encodeSession(
  session: Session,
  env: NodeJS.ProcessEnv = process.env,
  nowMs: number = Date.now(),
): Promise<string> {
  const secret = resolveSessionSecret(env);
  const payload = utf8Encode(JSON.stringify({ ...session, expiresAt: nowMs + SESSION_LIFETIME_MS }));
  const signature = await hmacSha256(secret, payload);
  return `${bytesToBase64Url(payload)}.${bytesToBase64Url(signature)}`;
}

export async function decodeSession(
  raw: string | undefined,
  env: NodeJS.ProcessEnv = process.env,
  nowMs: number = Date.now(),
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
    return parseSessionPayload(utf8Decode(payload), nowMs);
  } catch {
    return null;
  }
}
