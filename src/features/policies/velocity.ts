/** Reads a velocity limit the way every screen phrases it. */
export function velocityLabel(perHour: number | null | undefined): string {
  return perHour == null ? "No velocity limit" : `${perHour} requests per hour`;
}

/** A whole number of requests per hour, or null for blank and for anything that is not one. */
export function parseVelocity(value: string): number | null {
  const trimmed = value.trim();
  return /^[1-9]\d*$/.test(trimmed) ? Number(trimmed) : null;
}

/** A velocity as the text a form field holds. */
export function velocityDraftValue(perHour: number | null): string {
  return perHour == null ? "" : String(perHour);
}
