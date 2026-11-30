"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export type AuthMode = "login" | "signup";

/** idle: at rest. cover: the stage floods the frame. reveal: it pulls back to its new side. */
export type AuthPhase = "idle" | "cover" | "reveal";

/** How long the flood takes before the page underneath is swapped. */
export const COVER_MS = 520;
/** How long the new page takes to settle: the ebb plus the last form row rising in. */
export const REVEAL_MS = 840;

/** The flood needs the side-by-side layout, and visitors who accept motion. */
const FLIGHT_MEDIA = "(min-width: 1025px) and (prefers-reduced-motion: no-preference)";

type Flight = { from: string; to: AuthMode; href: string };

/** Holds a switch between sign in and sign up until the stage has covered the swap. */
export function useAuthFlight(mode: AuthMode) {
  const router = useRouter();
  const pathname = usePathname();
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
