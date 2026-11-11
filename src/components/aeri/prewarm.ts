// src/components/aeri/prewarm.ts
export type PrewarmDeps = {
  fetchModel: () => Promise<unknown>;
  importScene: () => Promise<unknown>;
};

const defaultDeps: PrewarmDeps = {
  fetchModel: () => fetch("/aeri/aeri.glb"),
  importScene: () => import("./createAeriScene"),
};

let started: Promise<void> | null = null;

/**
 * Warm the HTTP cache and module cache for the 3D AERI so the mascot is usually ready before it is seen.
 * Best-effort: a failure here is not an error, because AeriMascot repeats the same loads and reports
 * "unavailable" itself if they truly fail.
 */
export function prewarmAeri(deps: PrewarmDeps = defaultDeps): Promise<void> {
  if (!started) {
    started = Promise.allSettled([deps.fetchModel(), deps.importScene()]).then(() => undefined);
  }
  return started;
}

export function resetPrewarmForTests(): void {
  started = null;
}
