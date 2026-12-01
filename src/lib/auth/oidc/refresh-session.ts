import { fetchOidcDiscovery, readOidcEnv } from "./discovery";
import { metaFromTokenResponse, refreshAccessToken } from "./token-exchange";
import {
  clearOidcCookies,
  decodeOidcMeta,
  OIDC_AT_COOKIE,
  OIDC_RT_COOKIE,
  OIDC_META_COOKIE,
  setOidcCookies,
  type CookieStore,
} from "./tokens";

const DEFAULT_SKEW_SEC = 60;

/** True when access-token exp is missing-safe: only refresh when we know expiry is near. */
export function accessTokenNeedsRefresh(
  exp: number | undefined,
  nowSec: number = Math.floor(Date.now() / 1000),
  skewSec: number = DEFAULT_SKEW_SEC,
): boolean {
  if (typeof exp !== "number" || !Number.isFinite(exp)) return false;
  return exp <= nowSec + skewSec;
}

/**
 * If the OIDC access cookie is near expiry and a refresh token exists, refresh once and rewrite cookies.
 * Failure clears the OIDC cookie family so the BFF can return 401.
 */
export async function refreshOidcSessionIfNeeded(
  store: CookieStore,
  options: {
    env?: NodeJS.ProcessEnv;
    fetchImpl?: typeof fetch;
    nowSec?: number;
    skewSec?: number;
  } = {},
): Promise<"ok" | "unauthenticated"> {
  const env = options.env ?? process.env;
  const access = store.get(OIDC_AT_COOKIE)?.value?.trim();
  if (!access) return "unauthenticated";

  const meta = await decodeOidcMeta(store.get(OIDC_META_COOKIE)?.value, env);
  const nowSec = options.nowSec ?? Math.floor(Date.now() / 1000);
  if (!accessTokenNeedsRefresh(meta?.exp, nowSec, options.skewSec ?? DEFAULT_SKEW_SEC)) {
    return "ok";
  }

  const refreshToken = store.get(OIDC_RT_COOKIE)?.value?.trim();
  if (!refreshToken) {
    if (typeof meta?.exp === "number" && meta.exp <= nowSec) {
      clearOidcCookies(store);
      return "unauthenticated";
    }
    return "ok";
  }

  try {
    const oidc = readOidcEnv(env);
    const discovery = await fetchOidcDiscovery(oidc.issuer, options.fetchImpl);
    const tokens = await refreshAccessToken({
      tokenEndpoint: discovery.token_endpoint,
      refreshToken,
      env,
      fetchImpl: options.fetchImpl,
    });
    const fromTokens = metaFromTokenResponse(tokens);
    const nextMeta = fromTokens ?? {
      sub: meta?.sub ?? "",
      ...(meta?.email ? { email: meta.email } : {}),
      ...(typeof tokens.expires_in === "number" ? { exp: nowSec + tokens.expires_in } : {}),
    };
    if (!nextMeta.sub) {
      clearOidcCookies(store);
      return "unauthenticated";
    }
    await setOidcCookies(
      store,
      {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        meta: nextMeta,
      },
      env,
    );
    return "ok";
  } catch {
    clearOidcCookies(store);
    return "unauthenticated";
  }
}
