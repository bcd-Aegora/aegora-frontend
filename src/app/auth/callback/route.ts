import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { resolveAuthMode } from "@/lib/auth/mode";
import { fetchOidcDiscovery, readOidcEnv } from "@/lib/auth/oidc/discovery";
import { decodeOidcTransit, OIDC_TRANSIT_COOKIE } from "@/lib/auth/oidc/pkce";
import { exchangeAuthorizationCode, metaFromTokenResponse } from "@/lib/auth/oidc/token-exchange";
import { setOidcCookies } from "@/lib/auth/oidc/tokens";
import { SESSION_COOKIE } from "@/lib/auth/session";

function fail(request: Request): NextResponse {
  return NextResponse.redirect(new URL("/login?error=oidc", request.url));
}

export async function GET(request: Request) {
  if (resolveAuthMode() !== "oidc") {
    return NextResponse.redirect(new URL("/login?error=auth_mode", request.url));
  }

  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  if (!code || !state) return fail(request);

  const store = await cookies();
  const transit = await decodeOidcTransit(store.get(OIDC_TRANSIT_COOKIE)?.value);
  store.delete(OIDC_TRANSIT_COOKIE);
  if (!transit || transit.state !== state) return fail(request);

  try {
    const oidc = readOidcEnv();
    const discovery = await fetchOidcDiscovery(oidc.issuer);
    const tokens = await exchangeAuthorizationCode({
      tokenEndpoint: discovery.token_endpoint,
      code,
      codeVerifier: transit.verifier,
    });
    const meta = metaFromTokenResponse(tokens);
    if (!meta) return fail(request);

    // Prefer a single auth family on the console.
    store.delete(SESSION_COOKIE);
    await setOidcCookies(store, {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      meta,
    });

    // Local smoke only: grant this Auth0 subject OWNER on ws_demo so API calls are not 403.
    if (process.env.NODE_ENV !== "production") {
      const apiBase = (process.env.AEGORA_API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL ?? "").replace(
        /\/$/,
        "",
      );
      if (apiBase) {
        try {
          await fetch(`${apiBase}/v1/dev/claim-demo-workspace`, {
            method: "POST",
            headers: { authorization: `Bearer ${tokens.access_token}` },
            cache: "no-store",
            signal: AbortSignal.timeout(8_000),
          });
        } catch {
          // Soft-fail: login still succeeds; missing membership shows as API 403 until claim works.
        }
      }
    }

    return NextResponse.redirect(new URL(transit.next, request.url));
  } catch {
    return fail(request);
  }
}
