import type { Metadata } from "next";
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
  return (
    <AuthForm
      mode="signup"
      authMode={resolveAuthMode()}
      next={safeNextPath(typeof next === "string" ? next : null)}
      initialFailure={sessionFailureMessage(error)}
    />
  );
}
