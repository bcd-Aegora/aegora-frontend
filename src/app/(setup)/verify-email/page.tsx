import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { WorkspaceLookupFailed } from "@/features/dashboard/WorkspaceLookupFailed";
import { VerifyEmailStep } from "@/features/onboarding/VerifyEmailStep";
import { resolveDashboardAccess } from "@/lib/auth/resolve-dashboard-access";

export const metadata: Metadata = {
  title: "Verify your email — Aegora",
};

/**
 * Where an OIDC sign-in lands while the IdP has not confirmed the email. Once `GET /v1/me`
 * reports it verified (which also binds any invites), the person goes on to the console, where
 * they see the invited workspace or, with none, the create-workspace step.
 */
export default async function VerifyEmailPage() {
  const access = await resolveDashboardAccess();
  if (access.state === "signed_out") redirect("/login?next=/verify-email");
  if (access.state === "unavailable") return <WorkspaceLookupFailed />;
  if (access.state !== "unverified") redirect("/overview");

  return <VerifyEmailStep email={access.email} />;
}
