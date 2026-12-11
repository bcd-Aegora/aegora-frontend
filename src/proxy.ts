import { NextResponse, type NextRequest } from "next/server";
import { DASHBOARD_HREFS } from "@/features/dashboard/nav";
import { resolveAuthMode } from "@/lib/auth/mode";
import { decodeOidcMeta, OIDC_AT_COOKIE, OIDC_META_COOKIE } from "@/lib/auth/oidc/tokens";
import { publicUrl } from "@/lib/auth/public-url";
import { decodeSession, SESSION_COOKIE } from "@/lib/auth/session";

const DASHBOARD_PREFIXES = DASHBOARD_HREFS;

function isDashboardPath(pathname: string): boolean {
  return DASHBOARD_PREFIXES.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

async function isAuthed(request: NextRequest): Promise<boolean> {
  const mode = resolveAuthMode();
  if (mode === "oidc") {
    const access = request.cookies.get(OIDC_AT_COOKIE)?.value?.trim();
    if (!access) return false;
    const meta = await decodeOidcMeta(request.cookies.get(OIDC_META_COOKIE)?.value);
    return Boolean(meta);
  }
  if (mode === "demo") {
    return Boolean(await decodeSession(request.cookies.get(SESSION_COOKIE)?.value));
  }
  return false;
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const authed = await isAuthed(request);

  if (isDashboardPath(pathname) && !authed) {
    const login = publicUrl("/login", request);
    login.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }

  if ((pathname === "/login" || pathname === "/signup") && authed) {
    return NextResponse.redirect(publicUrl("/overview", request));
  }

  return NextResponse.next();
}

// Matcher must be a compile-time literal array (Next cannot parse .map / spreads).
// Keep these paths aligned with DASHBOARD_NAV / DASHBOARD_HREFS.
export const config = {
  matcher: [
    "/overview/:path*",
    "/agents/:path*",
    "/policies/:path*",
    "/approvals/:path*",
    "/services/:path*",
    "/transactions/:path*",
    "/trust/:path*",
    "/provider/:path*",
    "/developers/:path*",
    "/status/:path*",
    "/settings/:path*",
    "/welcome/:path*",
    "/workspaces/:path*",
    "/verify-email/:path*",
    "/login",
    "/signup",
  ],
};
