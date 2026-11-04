import { NextResponse, type NextRequest } from "next/server";
import { DASHBOARD_HREFS } from "@/features/dashboard/nav";
import { decodeSession, SESSION_COOKIE } from "@/lib/auth/session";

const DASHBOARD_PREFIXES = DASHBOARD_HREFS;

function isDashboardPath(pathname: string): boolean {
  return DASHBOARD_PREFIXES.some((path) => pathname === path || pathname.startsWith(`${path}/`));
}

function nextWithPathname(request: NextRequest, pathname: string) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-aegora-pathname", pathname);
  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = decodeSession(request.cookies.get(SESSION_COOKIE)?.value);
  const authed = Boolean(session);

  if (isDashboardPath(pathname) && !authed) {
    const login = new URL("/login", request.url);
    login.searchParams.set("next", pathname);
    return NextResponse.redirect(login);
  }

  if ((pathname === "/login" || pathname === "/signup") && authed) {
    return NextResponse.redirect(new URL("/overview", request.url));
  }

  return nextWithPathname(request, pathname);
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
    "/settings/:path*",
    "/login",
    "/signup",
  ],
};
