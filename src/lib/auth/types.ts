/** Demo console roles — UX only; backend `WorkspaceRole` remains authoritative. */
export type SessionRole = "owner" | "admin" | "developer" | "reviewer";

export type Session = {
  /** How this console session was established. */
  kind: "demo" | "oidc";
  userId: string;
  email: string;
  workspaceId: string;
  workspaceName: string;
  /**
   * Demo: from the HMAC session. OIDC: from `workspace_memberships.role` (API remains authoritative).
   */
  role: SessionRole;
};

export type SignInInput = {
  email: string;
  password: string;
};

export type SignUpInput = {
  email: string;
  password: string;
  workspace: string;
};
