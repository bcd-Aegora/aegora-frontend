export type AeriMood = "idle" | "happy" | "calm" | "shut";

export const AERI_LABELS: Record<AeriMood, string> = {
  idle: "AERI is listening",
  happy: "ALLOW · Happy and ready",
  calm: "REVIEW · Waiting for a human",
  shut: "BLOCK · Request stopped",
};
