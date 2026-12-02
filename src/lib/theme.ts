/** Appearance preference stored in the browser. `system` follows the OS. */
export type ThemePreference = "light" | "dark" | "system";

/** What the page actually paints after resolving `system`. */
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "aegora.theme";

export const THEME_PREFERENCES: readonly ThemePreference[] = ["light", "dark", "system"];

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

export function readStoredThemePreference(): ThemePreference {
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemePreference(raw)) return raw;
  } catch {
    /* private mode / blocked storage */
  }
  return "system";
}

export function writeStoredThemePreference(preference: ThemePreference) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference);
  } catch {
    /* ignore */
  }
}

export function systemPrefersDark(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function resolveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference === "system") return systemPrefersDark() ? "dark" : "light";
  return preference;
}

/** Apply the resolved theme to `<html>` before paint where possible. */
export function applyResolvedTheme(resolved: ResolvedTheme) {
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
}

/**
 * Inline boot script: set `data-theme` before React hydrates so the first paint
 * matches the saved preference (or the OS when preference is `system`).
 */
export const THEME_BOOT_SCRIPT = `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var p=localStorage.getItem(k);var dark=window.matchMedia("(prefers-color-scheme: dark)").matches;var t=(p==="dark"||(p!=="light"&&dark))?"dark":"light";document.documentElement.dataset.theme=t;document.documentElement.style.colorScheme=t;}catch(e){}})();`;
