import { DASHBOARD_NAV } from "@/features/dashboard/nav";
import { DEFAULT_NEXT } from "@/lib/auth/session";

/** The console page a visitor was sent here from, or null when there is nothing worth naming. */
export function destinationLabel(next: string): string | null {
  if (next === DEFAULT_NEXT) return null;
  const path = next.split(/[?#]/)[0];
  const item = DASHBOARD_NAV.find(({ href }) => path === href || path.startsWith(`${href}/`));
  return item && item.href !== DEFAULT_NEXT ? item.label : null;
}

/** Link between sign in and sign up without losing where the visitor was going. */
export function authHref(page: "/login" | "/signup", next: string): string {
  return next === DEFAULT_NEXT ? page : `${page}?next=${encodeURIComponent(next)}`;
}
