import type { Metadata } from "next";
import { TrustPage } from "@/features/trust/TrustPage";
import { getSession } from "@/lib/auth/get-session";

export const metadata: Metadata = { title: "Audit — Aegora" };

export default async function Page() {
  const session = await getSession();
  return <TrustPage workspaceId={session?.workspaceId ?? "ws_demo"} role={session?.role ?? "owner"} />;
}
