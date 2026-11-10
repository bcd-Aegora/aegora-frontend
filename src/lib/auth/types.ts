export type Session = {
  userId: string;
  email: string;
  workspaceId: string;
  workspaceName: string;
  /** Demo stub only. UI must never treat this as authoritative. */
  role: "owner";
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
