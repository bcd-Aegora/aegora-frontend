import type { SessionRole } from "./types";

/** Accents only; page/rail ground is fixed pearl. */
export const ROLE_THEME: Record<
  SessionRole,
  {
    label: string;
    accent: string;
    accentHover: string;
  }
> = {
  owner: {
    label: "Owner",
    accent: "#192b78",
    accentHover: "#30449a",
  },
  admin: {
    label: "Finance admin",
    accent: "#1a6f8c",
    accentHover: "#1a8fb0",
  },
  developer: {
    label: "Developer",
    accent: "#3d5aa8",
    accentHover: "#5267ba",
  },
  reviewer: {
    label: "Reviewer",
    accent: "#6b5a9a",
    accentHover: "#8470b5",
  },
};

/** Friendly label from email local-part for chrome (e.g. admin@… → Admin). */
export function displayNameFromEmail(email: string): string {
  const local = (email.split("@")[0] ?? email).trim();
  if (!local) return "User";
  return local
    .replace(/[._-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function initialsFromEmail(email: string): string {
  const name = displayNameFromEmail(email);
  const parts = name.split(" ").filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}
