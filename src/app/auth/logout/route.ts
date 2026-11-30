import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { readOidcEnv } from "@/lib/auth/oidc/discovery";
import { OIDC_TRANSIT_COOKIE } from "@/lib/auth/oidc/pkce";
import { clearOidcCookies } from "@/lib/auth/oidc/tokens";
import { SESSION_COOKIE } from "@/lib/auth/session";

async function logout(request: Request): Promise<NextResponse> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  store.delete(OIDC_TRANSIT_COOKIE);
  clearOidcCookies(store);

  const oidc = readOidcEnv();
  const postLogout = new URL("/login?signedOut=1", request.url).toString();
  if (oidc.endSessionUrl) {
    const end = new URL(oidc.endSessionUrl);
    end.searchParams.set("post_logout_redirect_uri", postLogout);
    if (oidc.clientId) end.searchParams.set("client_id", oidc.clientId);
    return NextResponse.redirect(end);
  }
  return NextResponse.redirect(new URL("/login?signedOut=1", request.url));
}

export async function GET(request: Request) {
  return logout(request);
}

export async function POST(request: Request) {
  return logout(request);
}