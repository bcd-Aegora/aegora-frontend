import type { SessionRole } from "./types";

/** Fixed demo identity for local UI exploration — not production auth. */
export const DEMO_LOGIN = {
  email: "demo@aegora.dev",
  password: "DemoPass123",
  workspaceName: "Demo workspace",
} as const;

/** Subjects seeded by backend `POST /v1/dev/bootstrap` (Matrix A). */
export const DEMO_ROLE_PROFILES: Record<
  SessionRole,
  { userId: string; email: string; label: string }
> = {
  owner: {
    userId: "user_demo",
    email: "demo@aegora.dev",
    label: "Owner",
  },
  admin: {
    userId: "user_admin",
    email: "admin@aegora.dev",
    label: "Finance admin",
  },
  developer: {
    userId: "user_developer",
    email: "developer@aegora.dev",
    label: "Developer",
  },
  reviewer: {
    userId: "user_reviewer",
    email: "reviewer@aegora.dev",
    label: "Reviewer",
  },
};

export const SESSION_ROLES: readonly SessionRole[] = [
  "owner",
  "admin",
  "developer",
  "reviewer",
];

export function isSessionRole(value: string): value is SessionRole {
  return (SESSION_ROLES as readonly string[]).includes(value);
}
