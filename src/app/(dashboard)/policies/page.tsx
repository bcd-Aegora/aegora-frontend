import type { Metadata } from "next";
import { Suspense } from "react";
import { PoliciesPage } from "@/features/policies/PoliciesPage";
import { getSession } from "@/lib/auth/get-session";

export const metadata: Metadata = { title: "Spending rules — Aegora" };

export default async function Page() {
  const session = await getSession();
  return (
    <Suspense fallback={null}>
      <PoliciesPage
        workspaceId={session?.workspaceId ?? "ws_demo"}
        role={session?.role ?? "owner"}
      />
    </Suspense>
  );
}
