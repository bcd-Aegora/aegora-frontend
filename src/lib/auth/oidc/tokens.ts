import { resolveSessionSecret } from "../session";
import {
  base64UrlToBytes,
  bytesToBase64Url,
  hmacSha256,
  timingSafeEqual,
  utf8Decode,
  utf8Encode,
} from "./crypto-bytes";

export const OIDC_AT_COOKIE = "aegora_oidc_at";
export const OIDC_RT_COOKIE = "aegora_oidc_rt";
export const OIDC_META_COOKIE = "aegora_oidc_meta";

export const OIDC_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: process.env.NODE_ENV === "production",
};

export type OidcMeta = {
  sub: string;
  email?: string;
  exp?: number;
};

/** Minimal cookie store shape (Next.js `cookies()` / test doubles). */
export type CookieStore = {
  set: (name: string, value: string, options?: Record<string, unknown>) => void;
  delete: (name: string) => void;
  get: (name: string) => { value: string } | undefined;
};

export async function encodeOidcMeta(
  meta: OidcMeta,
  env: NodeJS.ProcessEnv = process.env,
): Promise<string> {
  const secret = resolveSessionSecret(env);
  const body: OidcMeta = { sub: meta.sub };
  if (typeof meta.email === "string" && meta.email) body.email = meta.email;
  if (typeof meta.exp === "number" && Number.isFinite(meta.exp)) body.exp = meta.exp;
  const bytes = utf8Encode(JSON.stringify(body));
  const signature = await hmacSha256(secret, bytes);
  return `${bytesToBase64Url(bytes)}.${bytesToBase64Url(signature)}`;
}

export async function decodeOidcMeta(
  raw: string | undefined,
  env: NodeJS.ProcessEnv = process.env,
): Promise<OidcMeta | null> {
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
    const parsed = JSON.parse(utf8Decode(payload)) as Partial<OidcMeta>;
    if (typeof parsed.sub !== "string" || !parsed.sub) return null;
    const meta: OidcMeta = { sub: parsed.sub };
    if (typeof parsed.email === "string") meta.email = parsed.email;
    if (typeof parsed.exp === "number" && Number.isFinite(parsed.exp)) meta.exp = parsed.exp;
    return meta;
  } catch {
    return null;
  }
}

export function clearOidcCookies(store: CookieStore): void {
  store.delete(OIDC_AT_COOKIE);
  store.delete(OIDC_RT_COOKIE);
  store.delete(OIDC_META_COOKIE);
}

export async function setOidcCookies(
  store: CookieStore,
  tokens: { accessToken: string; refreshToken?: string; meta: OidcMeta },
  env: NodeJS.ProcessEnv = process.env,
): Promise<void> {
  store.set(OIDC_AT_COOKIE, tokens.accessToken, OIDC_COOKIE_OPTIONS);
  if (tokens.refreshToken) {
    store.set(OIDC_RT_COOKIE, tokens.refreshToken, OIDC_COOKIE_OPTIONS);
  } else {
    store.delete(OIDC_RT_COOKIE);
  }
  store.set(OIDC_META_COOKIE, await encodeOidcMeta(tokens.meta, env), OIDC_COOKIE_OPTIONS);
}
