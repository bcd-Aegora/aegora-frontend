import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SettingsPage } from "@/features/dashboard/SettingsPage";
import { getSession } from "@/lib/auth/get-session";

export const metadata: Metadata = { title: "Settings — Aegora" };

export default async function Page() {
  const session = await getSession();
  if (!session) redirect("/login?next=/settings");
  return <SettingsPage session={session} />;
}
