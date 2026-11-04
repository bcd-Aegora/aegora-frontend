import type { AgentStatus } from "./types";

export const STATUS_CLASS: Record<AgentStatus, string> = {
  ACTIVE: "bg-[#e7f4ef] text-[#1d3b30]",
  PAUSED: "bg-[#fff0c4] text-[#644b17]",
  REVOKED: "bg-[#ffd8e2] text-[#7a2843]",
};
