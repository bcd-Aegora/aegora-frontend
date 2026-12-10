import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { resolveAuthMode } from "@/lib/auth/mode";
import { fetchOidcDiscovery, readOidcEnv } from "@/lib/auth/oidc/discovery";
import {
  createOauthState,
  createPkcePair,
  encodeOidcTransit,
  OIDC_TRANSIT_COOKIE,
} from "@/lib/auth/oidc/pkce";
import { OIDC_COOKIE_OPTIONS } from "@/lib/auth/oidc/tokens";
import { publicUrl } from "@/lib/auth/public-url";
import { safeNextPath } from "@/lib/auth/session";

export async function GET(request: Request) {
  if (resolveAuthMode() !== "oidc") {
    return NextResponse.redirect(publicUrl("/login?error=auth_mode", request));
  }

  const next = safeNextPath(new URL(request.url).searchParams.get("next"));
  const oidc = readOidcEnv();

  try {
    const discovery = await fetchOidcDiscovery(oidc.issuer);
    const { verifier, challenge } = await createPkcePair();
    const state = createOauthState();
    const transit = await encodeOidcTransit({ state, verifier, next });

    const authorize = new URL(discovery.authorization_endpoint);
    authorize.searchParams.set("response_type", "code");
    authorize.searchParams.set("client_id", oidc.clientId);
    authorize.searchParams.set("redirect_uri", oidc.redirectUri);
    authorize.searchParams.set("scope", oidc.scopes);
    authorize.searchParams.set("state", state);
    authorize.searchParams.set("code_challenge", challenge);
    authorize.searchParams.set("code_challenge_method", "S256");
    // Optional; IdPs differ on audience vs resource — set when your API JWT aud requires it.
    if (oidc.audience) {
      authorize.searchParams.set("audience", oidc.audience);
    }

    const response = NextResponse.redirect(authorize);
    const store = await cookies();
    store.set(OIDC_TRANSIT_COOKIE, transit, {
      ...OIDC_COOKIE_OPTIONS,
      maxAge: 600,
    });
    return response;
  } catch {
    return NextResponse.redirect(publicUrl("/login?error=oidc", request));
  }
}
