import type { Session, SessionRole } from "./types";
import { isSessionRole } from "./demo";

/** Demo stub cookie — not production security. Replace when backend auth lands. */
export const SESSION_COOKIE = "aegora_session";

/** Where sign-in lands when no safe destination was asked for. */
export const DEFAULT_NEXT = "/overview";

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

export function encodeSession(session: Session): string {
  return bytesToBase64Url(utf8Encode(JSON.stringify(session)));
}

export function decodeSession(raw: string | undefined): Session | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(utf8Decode(base64UrlToBytes(raw))) as Partial<Session>;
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
    return {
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
