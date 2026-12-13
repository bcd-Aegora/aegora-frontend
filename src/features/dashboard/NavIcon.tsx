import type { NavIconName } from "./nav";

const PATHS: Record<NavIconName, string> = {
  overview: "M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10",
  agents: "M12 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8ZM4.5 20a7.5 7.5 0 0 1 15 0",
  policies: "M7 3.5h8l3 3V20.5H7zM14.5 3.5v4h4M10 12h5M10 16h5",
  approvals: "M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17ZM8 12.3l2.8 2.8L16.2 9.4",
  services: "M4 7h16M4 12h16M4 17h10",
  transactions: "M4 8h13l-3-3M20 16H7l3 3",
  trust: "M12 3 5 6v5.5c0 4.2 2.8 7.4 7 9 4.2-1.6 7-4.8 7-9V6z",
  provider: "M4 20V9l8-5 8 5v11M9 20v-6h6v6",
  developers: "M8.5 8 4 12l4.5 4M15.5 8 20 12l-4.5 4M13.5 5.5 10.5 18.5",
  status: "M3 12h4l2.5-6 5 12 2.5-6H21",
  settings: "M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6ZM12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21",
};

export function NavIcon({ name }: { name: NavIconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
