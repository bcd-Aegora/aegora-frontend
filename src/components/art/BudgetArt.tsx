import { CYAN, ICE, INK, LILAC, PERIWINKLE, Spot, SURFACE, WARN, type SpotProps } from "./Spot";

/** A daily budget: a gauge part-way filled, with a coin. */
export function DailyBudgetArt({ className }: SpotProps) {
  return (
    <Spot className={className}>
      <rect x="18" y="14" width="76" height="60" rx="10" fill={SURFACE} />
      <path d="M34 58a22 22 0 0 1 44 0" stroke={PERIWINKLE} strokeWidth="6" />
      <path d="M34 58A22 22 0 0 1 45 38.9" strokeWidth="6" />
      <path d="M56 58l-8.5-11.5" strokeWidth="2.5" />
      <circle cx="56" cy="58" r="3.5" fill={INK} stroke="none" />
      <path d="M46 67h20" stroke={PERIWINKLE} />
      <circle cx="96" cy="22" r="12" fill={CYAN} />
      <circle cx="96" cy="22" r="6" />
    </Spot>
  );
}

/** A per-payment cap: payments rise to a ceiling and stop there. */
export function PaymentCapArt({ className }: SpotProps) {
  return (
    <Spot className={className}>
      <rect x="28" y="52" width="16" height="22" rx="4" fill={ICE} />
      <rect x="51" y="40" width="16" height="34" rx="4" fill={LILAC} />
      <rect x="74" y="28" width="16" height="46" rx="4" fill={CYAN} />
      <path d="M20 22h80" strokeDasharray="5 5" />
      <rect x="86" y="9" width="26" height="13" rx="6.5" fill={INK} stroke="none" />
      <path d="M93 15.5h12" stroke={SURFACE} />
    </Spot>
  );
}

/** A review threshold: a payment card paused for a person. */
export function ReviewThresholdArt({ className }: SpotProps) {
  return (
    <Spot className={className}>
      <rect x="12" y="18" width="60" height="50" rx="9" fill={SURFACE} />
      <path d="M22 32h28" />
      <path d="M22 43h40M22 54h20" stroke={PERIWINKLE} />
      <circle cx="88" cy="42" r="19" fill={ICE} />
      <circle cx="88" cy="36" r="6.5" fill={SURFACE} />
      <path d="M76.5 54.5c3-7.5 20-7.5 23 0" />
      <circle cx="103" cy="24" r="9" fill={WARN} stroke="none" />
      <path d="M100 20.5v7M106 20.5v7" stroke={SURFACE} strokeWidth="2.4" />
    </Spot>
  );
}

/** No budgets yet: a closed wallet waiting for its first limit. */
export function WalletArt({ className }: SpotProps) {
  return (
    <Spot className={className}>
      <rect x="26" y="20" width="56" height="36" rx="8" fill={LILAC} transform="rotate(-8 54 38)" />
      <rect x="20" y="28" width="72" height="46" rx="10" fill={SURFACE} />
      <path d="M20 40h72" stroke={PERIWINKLE} />
      <rect x="68" y="47" width="30" height="16" rx="8" fill={ICE} />
      <circle cx="77" cy="55" r="3" fill={INK} stroke="none" />
      <circle cx="98" cy="22" r="10" fill={CYAN} />
      <path d="M98 17v10M93 22h10" />
    </Spot>
  );
}
