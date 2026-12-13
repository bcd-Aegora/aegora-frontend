import type { StatusTone } from "@/components/ui/StatusBadge";
import { formatUtc } from "@/lib/format";

export type Delivery = {
  id: string;
  event: string;
  status: "PENDING" | "DELIVERED" | "FAILED";
  attempts: number;
  lastStatusCode: number | null;
  lastError: string | null;
  nextAttemptAt: string | null;
  createdAt: string;
  deliveredAt: string | null;
};

const LOOK: Record<Delivery["status"], { tone: StatusTone; label: string }> = {
  DELIVERED: { tone: "success", label: "Delivered" },
  PENDING: { tone: "warning", label: "Retrying" },
  FAILED: { tone: "danger", label: "Failed" },
};

export function describeDelivery(
  delivery: Pick<Delivery, "status" | "attempts" | "lastError" | "nextAttemptAt">,
): { tone: StatusTone; label: string; detail: string } {
  const detail = [
    `${delivery.attempts} ${delivery.attempts === 1 ? "attempt" : "attempts"}`,
    delivery.lastError,
    delivery.nextAttemptAt ? `next ${formatUtc(delivery.nextAttemptAt)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return { ...LOOK[delivery.status], detail };
}
