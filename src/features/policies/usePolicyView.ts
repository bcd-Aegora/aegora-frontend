"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_VIEW, readView, writeView, type PolicyView } from "./policyView";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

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

export function usePolicyView(): [PolicyView, (view: PolicyView) => void] {
  const view = useSyncExternalStore(
    subscribe,
    () => readView(browserStorage()),
    () => DEFAULT_VIEW,
  );
  const choose = (next: PolicyView) => {
    writeView(next, browserStorage());
    listeners.forEach((listener) => listener());
  };
  return [view, choose];
}