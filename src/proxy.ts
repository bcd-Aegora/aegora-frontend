import { NextResponse, type NextRequest } from "next/server";
import { DASHBOARD_HREFS } from "@/features/dashboard/nav";
import { decodeSession, SESSION_COOKIE } from "@/lib/auth/session";

const DASHBOARD_PREFIXES = DASHBOARD_HREFS;

function isDashboardPath(pathname: string): boolean {
  return DASHBOARD_PREFIXES.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = await decodeSession(request.cookies.get(SESSION_COOKIE)?.value);
  const authed = Boolean(session);

  if (isDashboardPath(pathname) && !authed) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }

  if ((pathname === "/login" || pathname === "/signup") && authed) {
    return NextResponse.redirect(new URL("/overview", request.url));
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
    "/preflight/:path*",
    "/approvals/:path*",
    "/services/:path*",
    "/transactions/:path*",
    "/trust/:path*",
    "/provider/:path*",
    "/developers/:path*",
    "/settings/:path*",
    "/login",
    "/signup",
  ],
};
