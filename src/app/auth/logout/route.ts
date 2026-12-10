import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { readOidcEnv } from "@/lib/auth/oidc/discovery";
import { idpLogoutRedirect } from "@/lib/auth/oidc/end-session";
import { OIDC_TRANSIT_COOKIE } from "@/lib/auth/oidc/pkce";
import { clearOidcCookies } from "@/lib/auth/oidc/tokens";
import { publicUrl } from "@/lib/auth/public-url";
import { SESSION_COOKIE } from "@/lib/auth/session";

async function logout(request: Request): Promise<NextResponse> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete(OIDC_TRANSIT_COOKIE);
  clearOidcCookies(store);

  const oidc = readOidcEnv();
  const postLogout = publicUrl("/login?signedOut=1", request).toString();
  // 303 so the browser follows with GET: sign-out forms POST here (see lib/auth/sign-out.ts),
  // and the IdP end-session endpoint expects a top-level GET navigation, not a replayed POST.
  if (oidc.endSessionUrl) {
    return NextResponse.redirect(idpLogoutRedirect(oidc.endSessionUrl, oidc.clientId, postLogout), 303);
  }
  return NextResponse.redirect(postLogout, 303);
}

export async function GET(request: Request) {
  return logout(request);
}

export async function POST(request: Request) {
  return logout(request);
}