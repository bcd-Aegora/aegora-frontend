export type AeriMood = "idle" | "happy" | "calm" | "shut";

/** AERI's body colour. Decision colours (allow, review, block) stay the same in every tone. */
export type AeriTone = "opal" | "lilac";

export const AERI_LABELS: Record<AeriMood, string> = {
  idle: "AERI is listening",
  happy: "ALLOW · Happy and ready",
  calm: "REVIEW · Waiting for a human",
  shut: "BLOCK · Request stopped",
};
