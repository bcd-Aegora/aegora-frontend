import type { SessionRole } from "./types";

/** Map API `WorkspaceRole` enum to console `SessionRole`. */
export function mapWorkspaceRole(role: string): SessionRole | null {
  switch (role) {
    case "OWNER":
      return "owner";
    case "ADMIN":
      return "admin";
    case "DEVELOPER":
      return "developer";
    case "REVIEWER":
      return "reviewer";
    default:
      return null;
  }
}
