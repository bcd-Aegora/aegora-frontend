import type { Metadata } from "next";
import { AuthForm } from "@/features/auth/AuthForm";
import { safeNextPath } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: "Create a workspace — Aegora",
};

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { next } = await searchParams;
  return <AuthForm mode="signup" next={safeNextPath(typeof next === "string" ? next : null)} />;
}
