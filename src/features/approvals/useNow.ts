"use client";

import { useSyncExternalStore } from "react";

const TICK_MS = 60_000;

let current = 0;
let timer: ReturnType<typeof setInterval> | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (timer === null) {
    current = Date.now();
    timer = setInterval(() => {
      current = Date.now();
      listeners.forEach((notify) => notify());
    }, TICK_MS);
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer !== null) {
      clearInterval(timer);
      timer = null;
      current = 0;
    }
  };
}

// The snapshot must be stable between ticks, so it is cached rather than read from Date.now() each call.
function getSnapshot(): number {
  if (current === 0) current = Date.now();
  return current;
}

/** Epoch ms, refreshed once a minute and shared by every subscriber. null on the server and before mount. */
export function useNow(): number | null {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}
