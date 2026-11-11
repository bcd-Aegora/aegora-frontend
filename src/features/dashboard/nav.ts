export type NavIconName =
  | "overview"
  | "agents"
  | "policies"
  | "approvals"
  | "services"
  | "transactions"
  | "trust"
  | "provider"
  | "settings";

export type NavItem = {
  href: string;
  label: string;
  icon: NavIconName;
  /** Group heading in the sidebar. */
  group: "Control" | "Commerce" | "Workspace";
};

export const DASHBOARD_NAV: readonly NavItem[] = [
  { href: "/overview", label: "Overview", icon: "overview", group: "Control" },
  { href: "/agents", label: "Agents", icon: "agents", group: "Control" },
  { href: "/policies", label: "Spending rules", icon: "policies", group: "Control" },
  { href: "/preflight", label: "Policy simulator", icon: "trust", group: "Control" },
  { href: "/approvals", label: "Approvals", icon: "approvals", group: "Control" },
  { href: "/services", label: "Service catalog", icon: "services", group: "Commerce" },
  { href: "/transactions", label: "Payments", icon: "transactions", group: "Commerce" },
  { href: "/trust", label: "Trust & audit", icon: "trust", group: "Commerce" },
  { href: "/provider", label: "Provider studio", icon: "provider", group: "Workspace" },
  { href: "/settings", label: "Settings", icon: "settings", group: "Workspace" },
];

/** Protected dashboard path prefixes used at runtime by the proxy. Matcher literals in proxy.ts must stay aligned. */
export const DASHBOARD_HREFS = DASHBOARD_NAV.map((item) => item.href);
