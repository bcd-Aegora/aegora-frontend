import type { Service } from "./types";

type LifecycleService = Pick<Service, "allowed">;

export function lifecycleLabel(service: LifecycleService): "Active" | "Paused" {
  return service.allowed ? "Active" : "Paused";
}

export function lifecycleStateKind(service: LifecycleService): "success" | "warning" {
  return service.allowed ? "success" : "warning";
}

export function lifecycleDescription(service: LifecycleService): string {
  if (service.allowed) {
    return "Agents may propose payments to this service. Each payment is still checked against Spending rules.";
  }
  return "Settle will not use this service while it is paused.";
}