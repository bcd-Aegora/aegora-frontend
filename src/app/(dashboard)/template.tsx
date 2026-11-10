import { Suspense } from "react";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { StateGate } from "@/features/dashboard/StateGate";

/**
 * A template (unlike a layout) remounts on every navigation, so each console page eases in.
 * The motion says "you moved to a new place" without delaying the content.
 * StateGate sits here so loading, error and permission-denied views are one shared surface.
 */
export default function DashboardTemplate({ children }: { children: React.ReactNode }) {
  return (
    <div className="page-in">
      <Suspense fallback={<PageSkeleton />}>
        <StateGate>{children}</StateGate>
      </Suspense>
    </div>
  );
}
