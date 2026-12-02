"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import {
  THEME_STORAGE_KEY,
  applyResolvedTheme,
  readStoredThemePreference,
  resolveTheme,
  systemPrefersDark,
  writeStoredThemePreference,
  type ResolvedTheme,
  type ThemePreference,
} from "@/lib/theme";

type ThemeListener = () => void;
const listeners = new Set<ThemeListener>();

function subscribePreference(onStoreChange: ThemeListener) {
  listeners.add(onStoreChange);
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === THEME_STORAGE_KEY) onStoreChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onStoreChange);
    window.removeEventListener("storage", onStorage);
  };
}

function emitPreference() {
  listeners.forEach((listener) => listener());
}

function getServerPreference(): ThemePreference {
  return "system";
}

function subscribeSystem(onStoreChange: ThemeListener) {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
}

function getServerSystemDark() {
  return false;
}

// Nothing changes after hydration, so there is nothing to subscribe to.
function subscribeHydration() {
  return () => undefined;
}

/**
 * Appearance preference + resolved light/dark. Setting preference writes localStorage
 * and updates `document.documentElement.dataset.theme`.
 */
export function useTheme() {
  const preference = useSyncExternalStore(
    subscribePreference,
    readStoredThemePreference,
    getServerPreference,
  );
  const systemDark = useSyncExternalStore(subscribeSystem, systemPrefersDark, getServerSystemDark);
  const resolved: ResolvedTheme =
    preference === "system" ? (systemDark ? "dark" : "light") : preference;

  // `hydrated` is false during server render and the first client render, then true. No effect needed.
  const hydrated = useSyncExternalStore(subscribeHydration, () => true, () => false);

  useEffect(() => {
    applyResolvedTheme(resolved);
  }, [resolved]);

  const setPreference = useCallback((next: ThemePreference) => {
    writeStoredThemePreference(next);
    applyResolvedTheme(resolveTheme(next));
    emitPreference();
  }, []);

  const toggleLightDark = useCallback(() => {
    const next: ThemePreference = resolved === "dark" ? "light" : "dark";
    setPreference(next);
  }, [resolved, setPreference]);

  return { preference, resolved, hydrated, setPreference, toggleLightDark };
}
