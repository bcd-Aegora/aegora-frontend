export const DASHBOARD_NAV = [
  { href: "/overview", label: "Overview" },
  { href: "/agents", label: "Agents" },
  { href: "/policies", label: "Policies" },
  { href: "/approvals", label: "Approvals" },
  { href: "/services", label: "Services" },
  { href: "/transactions", label: "Transactions" },
  { href: "/trust", label: "Trust" },
  { href: "/provider", label: "Provider" },
  { href: "/settings", label: "Settings" },
] as const;

/** Protected dashboard path prefixes used at runtime by middleware. Matcher literals in middleware.ts must stay aligned. */
export const DASHBOARD_HREFS = DASHBOARD_NAV.map((item) => item.href);
