"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_VIEW, readView, writeView, type AgentView } from "./agentView";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab changing the preference updates this one too.
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/** Reaching for `localStorage` itself can throw when site data is blocked. */
function browserStorage(): Pick<Storage, "getItem" | "setItem"> {
  try {
    return window.localStorage;
  } catch {
    return {
      getItem: () => {
        throw new Error("storage unavailable");
      },
      setItem: () => {},
    };
  }
}

/** The chosen layout of the agent list. The server renders the default, then the saved choice applies. */
export function useAgentView(): [AgentView, (view: AgentView) => void] {
  const view = useSyncExternalStore(
    subscribe,
    () => readView(browserStorage()),
    () => DEFAULT_VIEW,
  );
  const choose = (next: AgentView) => {
    writeView(next, browserStorage());
    listeners.forEach((listener) => listener());
  };
  return [view, choose];
}
