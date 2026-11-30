import { resolveSessionSecret, safeNextPath } from "../session";
import {
  base64UrlToBytes,
  bytesToBase64Url,
  hmacSha256,
  randomBase64Url,
  timingSafeEqual,
  utf8Decode,
  utf8Encode,
} from "./crypto-bytes";

/** Short-lived cookie holding PKCE verifier + OAuth state until callback. */
export const OIDC_TRANSIT_COOKIE = "aegora_oidc_transit";

export type OidcTransit = {
  state: string;
  verifier: string;
  next: string;
};

export async function createPkcePair(): Promise<{ verifier: string; challenge: string }> {
  const verifier = randomBase64Url(32);
  const digest = await crypto.subtle.digest("SHA-256", new Uint8Array(utf8Encode(verifier)));
  const challenge = bytesToBase64Url(new Uint8Array(digest));
  return { verifier, challenge };
}

export function createOauthState(): string {
  return randomBase64Url(24);
}

/** Cookie value: `base64url(payload).base64url(hmac)`. */
export async function encodeOidcTransit(
  payload: OidcTransit,
  env: NodeJS.ProcessEnv = process.env,
): Promise<string> {
  const secret = resolveSessionSecret(env);
  const body: OidcTransit = {
    state: payload.state,
    verifier: payload.verifier,
    next: safeNextPath(payload.next),
  };
  const bytes = utf8Encode(JSON.stringify(body));
  const signature = await hmacSha256(secret, bytes);
  return `${bytesToBase64Url(bytes)}.${bytesToBase64Url(signature)}`;
}

export async function decodeOidcTransit(
  raw: string | undefined,
  env: NodeJS.ProcessEnv = process.env,
): Promise<OidcTransit | null> {
  if (!raw) return null;
  const dot = raw.indexOf(".");
  if (dot <= 0 || dot === raw.length - 1) return null;

  let secret: string;
  try {
    secret = resolveSessionSecret(env);
  } catch {
    return null;
  }

  try {
    const payload = base64UrlToBytes(raw.slice(0, dot));
    const provided = base64UrlToBytes(raw.slice(dot + 1));
    const expected = await hmacSha256(secret, payload);
    if (!timingSafeEqual(provided, expected)) return null;
    const parsed = JSON.parse(utf8Decode(payload)) as Partial<OidcTransit>;
    if (
      typeof parsed.state !== "string" ||
      typeof parsed.verifier !== "string" ||
      typeof parsed.next !== "string" ||
      !parsed.state ||
      !parsed.verifier
    ) {
      return null;
    }
    return {
      state: parsed.state,
      verifier: parsed.verifier,
      next: safeNextPath(parsed.next),
    };
  } catch {
    return null;
  }
}
