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
  group: "Govern" | "Money" | "Workspace";
};

export const DASHBOARD_NAV: readonly NavItem[] = [
  { href: "/overview", label: "Overview", icon: "overview", group: "Govern" },
  { href: "/agents", label: "Agents", icon: "agents", group: "Govern" },
  { href: "/policies", label: "Policies", icon: "policies", group: "Govern" },
  { href: "/preflight", label: "Preflight demo", icon: "trust", group: "Govern" },
  { href: "/approvals", label: "Approvals", icon: "approvals", group: "Govern" },
  { href: "/services", label: "Services", icon: "services", group: "Money" },
  { href: "/transactions", label: "Transactions", icon: "transactions", group: "Money" },
  { href: "/trust", label: "Trust", icon: "trust", group: "Money" },
  { href: "/provider", label: "Provider", icon: "provider", group: "Workspace" },
  { href: "/settings", label: "Settings", icon: "settings", group: "Workspace" },
];

/** Protected dashboard path prefixes used at runtime by the proxy. Matcher literals in proxy.ts must stay aligned. */
export const DASHBOARD_HREFS = DASHBOARD_NAV.map((item) => item.href);
