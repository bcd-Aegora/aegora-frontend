/**
 * Combined home chrome handoff. Portal Nav stays mounted; this flag flips its
 * theme (light over portal → dark in film) once MarketingFilm crosses mid-viewport.
 */

export type HomeChrome = "portal" | "film";

/** Film takes the chrome once its top edge crosses this fraction of the viewport height. */
export const HOME_CHROME_HANDOFF = 0.5;

const ATTR = "data-home-chrome";

export function readHomeChrome(): HomeChrome {
  if (typeof document === "undefined") return "portal";
  return document.documentElement.getAttribute(ATTR) === "film" ? "film" : "portal";
}

export function writeHomeChrome(owner: HomeChrome) {
  if (typeof document === "undefined") return;
  const html = document.documentElement;
  if (html.getAttribute(ATTR) === owner) return;
  html.setAttribute(ATTR, owner);
  window.dispatchEvent(new CustomEvent("aegora:home-chrome", { detail: owner }));
}

/** Whether `#marketing` / the film root currently owns the fixed header. */
export function filmOwnsChrome(filmTop: number, viewportHeight = window.innerHeight): boolean {
  return filmTop < viewportHeight * HOME_CHROME_HANDOFF;
}
