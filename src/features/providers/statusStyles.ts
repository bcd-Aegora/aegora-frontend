import type { StatusTone } from "@/components/ui/StatusBadge";
import type { Health, Verification } from "./types";

export const VERIFICATION_TONE: Record<Verification, StatusTone> = {
  VERIFIED: "success",
  PENDING: "warning",
  UNVERIFIED: "danger",
};
export const VERIFICATION_LABEL: Record<Verification, string> = {
  VERIFIED: "Verified",
  PENDING: "Verification pending",
  UNVERIFIED: "Not verified",
};

export const HEALTH_TONE: Record<Health, StatusTone> = {
  HEALTHY: "success",
  DEGRADED: "warning",
  DOWN: "danger",
};
export const HEALTH_LABEL: Record<Health, string> = {
  HEALTHY: "Healthy",
  DEGRADED: "Degraded",
  DOWN: "Down",
};
