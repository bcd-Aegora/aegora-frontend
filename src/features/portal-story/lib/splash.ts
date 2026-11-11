/** Per-tab-session memory of the splash: the full loader plays once, then the hero reveals directly. */
export const SPLASH_KEY = "aegora:splash-seen";

/** Runs before first paint (inline in the Preloader) so a repeat visit never flashes the splash. */
export const SPLASH_GUARD_SCRIPT = `try{if(sessionStorage.getItem("${SPLASH_KEY}")==="1")document.documentElement.dataset.splash="seen"}catch(e){}`;

export function hasSeenSplash(): boolean {
  try {
    return window.sessionStorage.getItem(SPLASH_KEY) === "1";
  } catch {
    return false; // storage blocked (private mode, etc.): behave like a first visit
  }
}

export function markSplashSeen(): void {
  try {
    window.sessionStorage.setItem(SPLASH_KEY, "1");
  } catch {
    /* nothing to remember it with; the splash simply plays again next time */
  }
}
