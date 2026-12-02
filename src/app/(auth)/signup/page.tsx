import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthForm } from "@/features/auth/AuthForm";
import { resolveAuthMode } from "@/lib/auth/mode";
import { safeNextPath, sessionFailureMessage } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Create a workspace — Aegora",
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { next, error } = await searchParams;
  const authMode = resolveAuthMode();
  const safeNext = safeNextPath(typeof next === "string" ? next : null);

  // OIDC has one Continue path — no separate create-account page.
  if (authMode === "oidc" || authMode === "refuse") {
    const query = new URLSearchParams();
    if (safeNext) query.set("next", safeNext);
    if (typeof error === "string" && error) query.set("error", error);
    const suffix = query.size > 0 ? `?${query.toString()}` : "";
    redirect(`/login${suffix}`);
  }

  return (
    <AuthForm
      mode="signup"
      authMode={authMode}
      next={safeNext}
      initialFailure={sessionFailureMessage(error)}
    />
  );
}
