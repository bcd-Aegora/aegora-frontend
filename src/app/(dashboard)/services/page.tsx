import type { Metadata } from "next";
import { Suspense } from "react";
import { ServicesPage } from "@/features/providers/ServicesPage";
import { getSession } from "@/lib/auth/get-session";

export const metadata: Metadata = { title: "Service catalog — Aegora" };

export default async function Page() {
  const session = await getSession();
  // useSearchParams (search/filters live in the URL) needs a Suspense boundary.
  return (
    <Suspense fallback={null}>
      <ServicesPage
        workspaceId={session?.workspaceId ?? "ws_demo"}
        role={session?.role ?? "owner"}
      />
    </Suspense>
  );
}
