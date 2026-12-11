import { BAD, ICE, LILAC, OK, PERIWINKLE, Spot, SURFACE, type SpotProps } from "./Spot";

/** Reading a request: a receipt with amount and provider under a magnifier. */
export function ReadRequestArt({ className }: SpotProps) {
  return (
    <Spot className={className}>
      <path d="M22 12h48v62l-6-4-6 4-6-4-6 4-6-4-6 4-6-4-6 4z" fill={SURFACE} />
      <path d="M31 26h26" />
      <path d="M31 37h30M31 47h18" stroke={PERIWINKLE} />
      <circle cx="80" cy="44" r="16" fill={ICE} />
      <path d="M91.5 55.5l12 12" strokeWidth="4" />
      <path d="M74 40c2-4 6-5.5 10-4.5" stroke={SURFACE} />
      <circle cx="98" cy="20" r="7" fill={LILAC} stroke="none" />
    </Spot>
  );
}

/** Deciding: an approve and a reject control side by side. */
export function DecideArt({ className }: SpotProps) {
  return (
    <Spot className={className}>
      <rect x="14" y="20" width="92" height="46" rx="12" fill={SURFACE} />
      <rect x="22" y="30" width="36" height="26" rx="9" fill={OK} stroke="none" />
      <path d="M33 43l4.5 4.5 8-9" stroke={SURFACE} strokeWidth="2.6" />
      <rect x="62" y="30" width="36" height="26" rx="9" fill={ICE} />
      <path d="M75 38.5l10 9M85 38.5l-10 9" stroke={BAD} strokeWidth="2.6" />
    </Spot>
  );
}

/** The decision record: a clipboard of signed-off entries. */
export function DecisionLogArt({ className }: SpotProps) {
  return (
    <Spot className={className}>
      <rect x="30" y="14" width="56" height="62" rx="9" fill={SURFACE} />
      <rect x="46" y="9" width="24" height="11" rx="5" fill={LILAC} />
      <circle cx="43" cy="34" r="5" fill={OK} stroke="none" />
      <path d="M40.8 34l1.7 1.7 3-3.3" stroke={SURFACE} strokeWidth="1.7" />
      <path d="M53 34h22" />
      <circle cx="43" cy="50" r="5" fill={BAD} stroke="none" />
      <path d="M41 48l4 4M45 48l-4 4" stroke={SURFACE} strokeWidth="1.7" />
      <path d="M53 50h16" />
      <path d="M38 64h40" stroke={PERIWINKLE} strokeDasharray="3 4" />
      <circle cx="94" cy="58" r="10" fill={ICE} />
      <path d="M94 52.5V58l3.5 2.5" />
    </Spot>
  );
}
