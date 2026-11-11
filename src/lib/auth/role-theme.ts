import type { SessionRole } from "./types";

/**
 * Role accents drawn only from Aegora brand tokens (indigo / cyan / periwinkle / lilac).
 * Body ink stays brand-indigo; wash stays pearl. Differentiation is quiet, not costume.
 */
export const ROLE_THEME: Record<
  SessionRole,
  {
    label: string;
    chip: string;
    accent: string;
    accentHover: string;
    wash: string;
    bannerBg: string;
    bannerFg: string;
    railGlow: string;
  }
> = {
  owner: {
    label: "Owner",
    chip: "OWNER",
    accent: "#192b78",
    accentHover: "#30449a",
    wash: "radial-gradient(48rem 30rem at 6% -6%, #b3c6fb38, transparent 60%), radial-gradient(40rem 26rem at 94% 0%, #cab2f628, transparent 58%)",
    bannerBg: "linear-gradient(180deg, #f7f9ff, #eef2ffe6)",
    bannerFg: "#31417a",
    railGlow:
      "radial-gradient(18rem 14rem at 0% 0%, #b3c6fb24, transparent 68%), radial-gradient(16rem 14rem at 100% 12%, #a4e8f61a, transparent 62%)",
  },
  admin: {
    label: "Finance admin",
    chip: "ADMIN",
    accent: "#1a6f8c",
    accentHover: "#1a8fb0",
    wash: "radial-gradient(48rem 30rem at 6% -6%, #a4e8f638, transparent 60%), radial-gradient(40rem 26rem at 94% 0%, #b3c6fb24, transparent 58%)",
    bannerBg: "linear-gradient(180deg, #f5fafc, #eaf5f9e6)",
    bannerFg: "#0b4659",
    railGlow:
      "radial-gradient(18rem 14rem at 0% 0%, #a4e8f624, transparent 68%), radial-gradient(16rem 14rem at 100% 12%, #b3c6fb18, transparent 62%)",
  },
  developer: {
    label: "Developer",
    chip: "DEV",
    accent: "#3d5aa8",
    accentHover: "#5267ba",
    wash: "radial-gradient(48rem 30rem at 6% -6%, #b3c6fb42, transparent 60%), radial-gradient(40rem 26rem at 94% 0%, #a4e8f628, transparent 58%)",
    bannerBg: "linear-gradient(180deg, #f5f7ff, #e8eeffe6)",
    bannerFg: "#2a3f78",
    railGlow:
      "radial-gradient(18rem 14rem at 0% 0%, #b3c6fb28, transparent 68%), radial-gradient(16rem 14rem at 100% 12%, #cab2f61a, transparent 62%)",
  },
  reviewer: {
    label: "Reviewer",
    chip: "REVIEW",
    accent: "#6b5a9a",
    accentHover: "#8470b5",
    wash: "radial-gradient(48rem 30rem at 6% -6%, #cab2f638, transparent 60%), radial-gradient(40rem 26rem at 94% 0%, #ece5ff32, transparent 58%)",
    bannerBg: "linear-gradient(180deg, #f8f6ff, #f0ecffe6)",
    bannerFg: "#4a3f72",
    railGlow:
      "radial-gradient(18rem 14rem at 0% 0%, #cab2f624, transparent 68%), radial-gradient(16rem 14rem at 100% 12%, #b3c6fb18, transparent 62%)",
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
