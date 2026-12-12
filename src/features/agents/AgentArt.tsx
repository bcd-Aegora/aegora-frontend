import { CYAN, ICE, INK, LILAC, OK, PERIWINKLE, Spot, SURFACE } from "@/components/art/Spot";

/*
 * Spot illustrations for the agent flow, drawn in the shared Spot vocabulary (components/art/Spot).
 * Decorative only: the words beside them carry the meaning.
 */

export { NoMatchArt } from "@/components/art/Spot";

/** Step 1: an agent's identity card being added. */
export function CreateAgentArt({ className }: { className?: string }) {
  return (
    <Spot className={className}>
      <rect x="26" y="12" width="58" height="62" rx="10" fill={LILAC} stroke="none" opacity="0.45" transform="rotate(-7 55 43)" />
      <rect x="30" y="14" width="56" height="60" rx="10" fill={SURFACE} />
      <circle cx="58" cy="35" r="11" fill={ICE} />
      <path d="M54 34v.5M62 34v.5M54.5 39.5c2 2 5 2 7 0" />
      <path d="M45 56h26M50 63h16" />
      <circle cx="87" cy="22" r="11" fill={INK} />
      <path d="M87 17v10M82 22h10" stroke={SURFACE} />
    </Spot>
  );
}

/** Step 2: the limits an agent must stay inside. */
export function SpendingRulesArt({ className }: { className?: string }) {
  return (
    <Spot className={className}>
      <rect x="22" y="12" width="62" height="62" rx="10" fill={SURFACE} />
      <path d="M33 28h40M33 43h40M33 58h40" stroke={PERIWINKLE} strokeWidth="4" />
      <path d="M33 28h26M33 43h14M33 58h32" strokeWidth="4" />
      <circle cx="59" cy="28" r="5" fill={CYAN} />
      <circle cx="47" cy="43" r="5" fill={LILAC} />
      <circle cx="65" cy="58" r="5" fill={SURFACE} />
      <path d="M88 38l15 6v10c0 10-6 17-15 20-9-3-15-10-15-20V44z" fill={ICE} />
      <path d="M82 55l5 5 8-9" />
    </Spot>
  );
}

/** Step 3: a payment request passing the check before it reaches a provider. */
export function PaymentCheckArt({ className }: { className?: string }) {
  return (
    <Spot className={className}>
      <rect x="8" y="30" width="32" height="30" rx="7" fill={SURFACE} />
      <path d="M16 40h16M16 49h9" />
      <path d="M43 45h9M69 45h9" strokeDasharray="1 5" />
      <path d="M52 70V30c0-12 17-12 17 0v40" fill={ICE} />
      <circle cx="60.5" cy="45" r="8" fill={OK} stroke="none" />
      <path d="M56.5 45l3 3 5-6" stroke={SURFACE} />
      <rect x="80" y="26" width="32" height="38" rx="7" fill={SURFACE} />
      <path d="M80 38h32" />
      <path d="M88 50h16M92 57h8" stroke={PERIWINKLE} />
    </Spot>
  );
}

/** The new-agent form: an identity card having its name written in. */
export function NameAgentArt({ className }: { className?: string }) {
  return (
    <Spot className={className}>
      <rect x="22" y="14" width="58" height="60" rx="10" fill={SURFACE} />
      <circle cx="51" cy="34" r="10" fill={ICE} />
      <path d="M47.5 33v.5M54.5 33v.5M47.5 37.5c2 1.8 5 1.8 7 0" />
      <path d="M36 54h22" />
      <path d="M62 49v10" stroke={CYAN} strokeWidth="2.6" />
      <path d="M36 63h30" stroke={PERIWINKLE} />
      <g transform="rotate(35 94 40)">
        <rect x="89" y="10" width="11" height="40" rx="2.5" fill={LILAC} />
        <path d="M89 18h11" />
        <path d="M89 50l5.5 10 5.5-10z" fill={SURFACE} />
      </g>
    </Spot>
  );
}
