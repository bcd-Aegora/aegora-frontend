import type { StateKind } from "@/components/ui/statePanelModel";
import type { StatusTone } from "@/components/ui/StatusBadge";
import type { Service } from "./types";

type LifecycleService = Pick<Service, "allowed" | "apiStatus">;

export function isRevoked(service: Pick<Service, "apiStatus">): boolean {
  return service.apiStatus === "REVOKED";
}

export function lifecycleLabel(service: LifecycleService): "Active" | "Paused" | "Revoked" {
  if (service.apiStatus === "REVOKED") return "Revoked";
  return service.allowed ? "Active" : "Paused";
}

export function lifecycleStateKind(service: LifecycleService): StateKind {
  if (service.apiStatus === "REVOKED") return "dependency";
  return service.allowed ? "success" : "warning";
}

export function lifecycleBadgeTone(service: LifecycleService): StatusTone {
  if (service.apiStatus === "REVOKED") return "danger";
  return service.allowed ? "success" : "neutral";
}

export function lifecycleDescription(service: LifecycleService): string {
  if (service.apiStatus === "REVOKED") {
    return "Settle will not use a revoked service.";
  }
  if (service.allowed) {
    return "Agents may propose payments to this service. Each payment is still checked against Spending rules.";
  }
  return "Settle will not use this service while it is paused.";
}