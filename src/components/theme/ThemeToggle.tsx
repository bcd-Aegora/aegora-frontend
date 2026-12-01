"use client";

import type { ReactNode } from "react";
import type { ThemePreference } from "@/lib/theme";
import { useTheme } from "./useTheme";

type ThemeToggleProps = {
  /**
   * `segmented` — Settings appearance control (Light / Dark / System).
   * `icon` — compact topbar / auth chrome control that flips light ↔ dark.
   */
  variant?: "segmented" | "icon";
  className?: string;
};

function SunIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={className ?? "h-4 w-4"}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="8" cy="8" r="2.75" />
      <path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M12.6 3.4l-1.1 1.1M4.5 11.5l-1.1 1.1" />
    </svg>
  );
}

function MoonIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={className ?? "h-4 w-4"}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M13.2 9.1A5.5 5.5 0 0 1 6.9 2.8 5.6 5.6 0 1 0 13.2 9.1Z" />
    </svg>
  );
}

function SystemIcon({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className={className ?? "h-4 w-4"}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="2.5" y="3.5" width="11" height="8" rx="1.5" />
      <path d="M6 13.5h4M8 11.5v2" />
    </svg>
  );
}

const SEGMENTED: { value: ThemePreference; label: string; icon: ReactNode }[] = [
  { value: "light", label: "Light", icon: <SunIcon /> },
  { value: "dark", label: "Dark", icon: <MoonIcon /> },
  { value: "system", label: "System", icon: <SystemIcon /> },
];

/** Appearance control: Settings gets the full segmented choice; chrome gets a quiet icon flip. */
export function ThemeToggle({ variant = "segmented", className = "" }: ThemeToggleProps) {
  const { preference, resolved, hydrated, setPreference, toggleLightDark } = useTheme();

  if (variant === "icon") {
    const nextLabel = resolved === "dark" ? "Switch to light mode" : "Switch to dark mode";
    return (
      <button
        type="button"
        className={`theme-toggle-icon ${className}`.trim()}
        aria-label={nextLabel}
        title={nextLabel}
        onClick={toggleLightDark}
        data-resolved={hydrated ? resolved : undefined}
      >
        {resolved === "dark" ? <SunIcon /> : <MoonIcon />}
      </button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Appearance"
      className={`theme-toggle-segmented ${className}`.trim()}
      data-hydrated={hydrated || undefined}
    >
      {SEGMENTED.map((option) => {
        const selected = preference === option.value;
        return (
          <button
            key={option.value}
            type="button"
            aria-label={option.label}
            aria-pressed={selected}
            title={option.label}
            onClick={() => setPreference(option.value)}
            className="theme-toggle-segment"
            data-active={selected || undefined}
          >
            {option.icon}
            <span>{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
