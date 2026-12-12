import { BAD, CYAN, ICE, LILAC, OK, PERIWINKLE, Spot, SURFACE, type SpotProps } from "./Spot";

/** A provider's storefront with a verified badge. */
export function StorefrontArt({ className }: SpotProps) {
  return (
    <Spot className={className}>
      <rect x="26" y="32" width="64" height="42" rx="4" fill={SURFACE} />
      <path d="M22 32l7-14h58l7 14z" fill={LILAC} />
      <path d="M41.5 18l-3 14M58 18v14M74.5 18l3 14" />
      <rect x="51" y="50" width="14" height="24" rx="3" fill={ICE} />
      <rect x="32" y="42" width="13" height="11" rx="3" fill={CYAN} />
      <rect x="71" y="42" width="13" height="11" rx="3" fill={CYAN} />
      <circle cx="97" cy="22" r="11" fill={OK} stroke="none" />
      <path d="M92.5 22l3 3 5.5-6" stroke={SURFACE} strokeWidth="2.4" />
    </Spot>
  );
}

/** A price tag with the asset it is paid in and the network it settles on. */
export function PriceTagArt({ className }: SpotProps) {
  return (
    <Spot className={className}>
      <path d="M22 20h34l24 24-24 24-34-34z" fill={SURFACE} />
      <circle cx="34" cy="31" r="4" fill={ICE} />
      <path d="M44 46h14M48 54h8" stroke={PERIWINKLE} />
      <circle cx="88" cy="60" r="12" fill={CYAN} />
      <path d="M88 54v12M84.5 57.5h5.5a2 2 0 0 1 0 4h-4a2 2 0 0 0 0 4h5.5" strokeWidth="1.6" />
      <path d="M90 19l12 7M102 26l-7 11" stroke={PERIWINKLE} />
      <circle cx="90" cy="19" r="4" fill={LILAC} />
      <circle cx="102" cy="26" r="4" fill={LILAC} />
      <circle cx="95" cy="37" r="4" fill={LILAC} />
    </Spot>
  );
}

/** Agents pay only what is listed: listed rows pass, an unlisted one is stopped. */
export function ListedOnlyArt({ className }: SpotProps) {
  return (
    <Spot className={className}>
      <rect x="16" y="12" width="62" height="62" rx="10" fill={SURFACE} />
      <circle cx="29" cy="28" r="5.5" fill={OK} stroke="none" />
      <path d="M26.5 28l2 2 3-3.5" stroke={SURFACE} strokeWidth="1.8" />
      <path d="M40 28h28" />
      <circle cx="29" cy="44" r="5.5" fill={OK} stroke="none" />
      <path d="M26.5 44l2 2 3-3.5" stroke={SURFACE} strokeWidth="1.8" />
      <path d="M40 44h22" />
      <circle cx="29" cy="60" r="5.5" fill={BAD} stroke="none" />
      <path d="M27 58l4 4M31 58l-4 4" stroke={SURFACE} strokeWidth="1.8" />
      <path d="M40 60h18" stroke={PERIWINKLE} strokeDasharray="3 4" />
      <rect x="86" y="34" width="26" height="22" rx="7" fill={ICE} />
      <path d="M99 34v-6" />
      <circle cx="99" cy="26" r="2.8" fill={CYAN} />
      <path d="M94 44v1.5M104 44v1.5" strokeWidth="2.6" />
    </Spot>
  );
}

/** No services yet: an open, empty box ready to be filled. */
export function EmptyCatalogArt({ className }: SpotProps) {
  return (
    <Spot className={className}>
      <path d="M26 40l34-12 34 12v26l-34 10-34-10z" fill={SURFACE} />
      <path d="M26 40l34 10 34-10M60 50v26" />
      <path d="M26 40l-8-12 34-10 8 10z" fill={ICE} />
      <path d="M94 40l8-12-34-10-8 10z" fill={LILAC} />
      <path d="M53 8l2 5M67 8l-2 5M60 4v6" stroke={PERIWINKLE} />
    </Spot>
  );
}
