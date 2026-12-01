"use client";

import { useState, useTransition } from "react";
import { BrandWordmark } from "@/components/brand/BrandWordmark";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { WorkspaceIcon } from "@/features/auth/authGuideIcons";
import { createWorkspaceAction } from "@/lib/auth/create-workspace-action";
import { signOutAction } from "@/lib/auth/actions";

type Props = {
  email: string;
};

/** Production invite-only empty state: signed in, no memberships yet. */
export function NoWorkspaceEmpty({ email }: Props) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-lg flex-col justify-center gap-8 px-6 py-16">
      <BrandWordmark />
      <div className="space-y-3">
        <p className="text-sm font-semibold uppercase tracking-[0.14em] text-brand-muted">Console</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-brand-indigo">
          No workspace yet
        </h1>
        <span
          className="block h-0.5 w-11 rounded-full bg-[color-mix(in_srgb,var(--brand-indigo)_55%,var(--brand-cyan))]"
          aria-hidden="true"
        />
        <p className="max-w-[42ch] text-base leading-relaxed text-brand-muted">
          Signed in as {email}. Create a workspace to become its owner, or ask an existing owner to
          add your account.
        </p>
      </div>

      <form
        className="glass space-y-4 rounded-2xl p-5 sm:p-6"
        action={(formData) => {
          setError(null);
          startTransition(async () => {
            const result = await createWorkspaceAction(formData);
            if (!result.ok) setError(result.message);
          });
        }}
      >
        <div className="flex items-center gap-3">
          <span className="auth-quietSeal" aria-hidden="true">
            <WorkspaceIcon />
          </span>
          <p className="text-sm font-semibold leading-snug text-brand-indigo">Open a workspace</p>
        </div>
        <Field
          appearance="outlined"
          label="Workspace name"
          name="name"
          type="text"
          autoComplete="organization"
          placeholder="Northwind finance"
          hint="You will be the owner of this workspace"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          readOnly={pending}
        />
        {error ? (
          <Notice tone="danger" className="!bg-bad-soft !shadow-none">
            {error}
          </Notice>
        ) : null}
        <Button type="submit" disabled={pending} className="min-h-12 w-full !text-base">
          {pending ? "Creating…" : "Create workspace"}
        </Button>
        <p className="text-center text-sm font-medium text-brand-muted">
          Policy decides every payment in the workspace you create
        </p>
      </form>

      <form action={signOutAction}>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-muted underline-offset-4 hover:text-brand-indigo hover:underline"
        >
          <svg
            viewBox="0 0 16 16"
            width="15"
            height="15"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6.25 3.25H3.75a1 1 0 0 0-1 1v7.5a1 1 0 0 0 1 1h2.5" />
            <path d="M10.25 10.75 13.25 8l-3-2.75" />
            <path d="M13 8H6.25" />
          </svg>
          Sign out
        </button>
      </form>
    </main>
  );
}
