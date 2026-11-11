/** Demo console roles — UX only; backend `WorkspaceRole` remains authoritative. */
export type SessionRole = "owner" | "admin" | "developer" | "reviewer";

export type Session = {
  userId: string;
  email: string;
  workspaceId: string;
  workspaceName: string;
  /** Demo stub only. UI must never treat this as authoritative. */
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
