import type { StatusTone } from "@/components/ui/StatusBadge";
import type { AgentStatus } from "./types";

export const STATUS_TONE: Record<AgentStatus, StatusTone> = {
  ACTIVE: "success",
  PAUSED: "warning",
  REVOKED: "danger",
};

export const STATUS_LABEL: Record<AgentStatus, string> = {
  ACTIVE: "Active",
  PAUSED: "Paused",
  REVOKED: "Revoked",
};

/** Plain-language effect of each state, shown so the consequence is never implicit. */
export const STATUS_EFFECT: Record<AgentStatus, string> = {
  ACTIVE: "Can propose payments. Each one is still checked against policy.",
  PAUSED: "Cannot propose payments until resumed.",
  REVOKED: "Permanently unable to propose payments.",
};
