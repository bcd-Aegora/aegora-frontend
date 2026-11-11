"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { ButtonLink, PageSkeleton, StatePanel } from "@/components/ui";
import { ApiClient } from "@/lib/api/client";
import { DASHBOARD_NAV } from "./nav";

/**
 * Demo switch for the states that mock data cannot produce on its own.
 * Add `?demo=loading`, `?demo=error` or `?demo=denied` to any console URL to preview it.
 * It only changes what this screen shows; the backend stays the authority on access and money.
 * Remove this component (and its use in template.tsx) when the API client supplies real states.
 */
export function StateGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const demo = useSearchParams().get("demo");
  // With a real API connected, a fake outage or fake "denied" screen would mislead, so the preview is off.
  const live = new ApiClient().isConfigured();
  if (live || (demo !== "loading" && demo !== "error" && demo !== "denied")) return <>{children}</>;

  const section =
    DASHBOARD_NAV.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`))?.label ??
    "This page";

  if (demo === "loading") return <PageSkeleton />;

  if (demo === "denied") {
    return (
      <StatePanel
        kind="denied"
        title={`You do not have access to ${section}`}
        actions={
          <>
            <ButtonLink href="/overview">Back to overview</ButtonLink>
            <ButtonLink href={pathname} variant="secondary">
              Exit demo state
            </ButtonLink>
          </>
        }
      >
        <p>
          Your role cannot open this part of the workspace. Nothing was changed. This screen is only a hint: the
          backend decides what each role may see or do.
        </p>
      </StatePanel>
    );
  }

  return (
    <StatePanel
      kind="error"
      title={`${section} is unavailable right now`}
      detail="Reference: dep_demo_0001"
      actions={
        <>
          <ButtonLink href={pathname}>Try again</ButtonLink>
          <ButtonLink href="/overview" variant="secondary">
            Back to overview
          </ButtonLink>
        </>
      }
    >
      <p>
        We could not reach the service that holds this data. Nothing was changed and no payment was sent. Decisions
        are never assumed while a service is down; they wait.
      </p>
    </StatePanel>
  );
}
