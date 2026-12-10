"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export type AuthMode = "login" | "signup";

/** idle: at rest. cover: the stage floods the frame. reveal: it pulls back to its new side. */
export type AuthPhase = "idle" | "cover" | "reveal";

/** How long the flood / bloom takes before the page underneath is swapped. */
export const COVER_MS = 900;
/** How long the new page takes to settle: the ebb plus the last form row rising in. */
export const REVEAL_MS = 1280;
/** CSS variable twin for the ebb animation (slightly under REVEAL_MS so rows finish cleanly). */
export const EBB_MS = 920;

/** Signature flight runs whenever motion is allowed (desktop flood, compact bloom on smaller screens). */
const FLIGHT_MEDIA = "(prefers-reduced-motion: no-preference)";

type Flight = { from: string; to: AuthMode; href: string };

/** Holds a switch between sign in and sign up until the stage has covered the swap. */
export function useAuthFlight(mode: AuthMode) {
  const pathname = usePathname();
  const router = useRouter();
  const [flight, setFlight] = useState<Flight | null>(null);
  const [flown, setFlown] = useState(false);
  // The route changing is what ends the cover, so a slow page keeps the stage closed until it is ready.
  const phase: AuthPhase = !flight ? "idle" : pathname === flight.from ? "cover" : "reveal";

  useEffect(() => {
    if (!flight) return;
    const timer =
      phase === "cover"
        ? setTimeout(() => router.push(flight.href), COVER_MS)
        : setTimeout(() => setFlight(null), REVEAL_MS);
    return () => clearTimeout(timer);
  }, [flight, phase, router]);

  /** For a link's `onNavigate`. Leaves the navigation alone when there is nothing to animate. */
  const start = (event: { preventDefault: () => void }, to: AuthMode, href: string) => {
    if (flight) {
      event.preventDefault();
      return;
    }
    if (to === mode || !window.matchMedia(FLIGHT_MEDIA).matches) return;
    event.preventDefault();
    setFlown(true);
    setFlight({ from: pathname, to, href });
  };

  return { phase, target: flight?.to ?? mode, flown, start };
}
