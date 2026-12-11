"use client";

import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { SIGN_OUT_PATH } from "@/lib/auth/sign-out";

/**
 * Shown when the console could not load your workspaces (rate limit, outage). It must not offer
 * to create a workspace: the person may already have several, we just could not read them.
 */
export function WorkspaceLookupFailed() {
  return (
    <main className="grid min-h-dvh place-items-center bg-brand-pearl px-6 text-ink">
      <section className="max-w-md space-y-4">
        <h1 className="text-3xl">We could not load your workspaces</h1>
        <Notice tone="danger">
          The Aegora API did not answer just now, possibly because of too many requests in a short
          time. Your workspaces and payments are unchanged. Wait a moment, then try again.
        </Notice>
        <div className="flex flex-wrap items-center gap-3">
          <Button onClick={() => window.location.reload()}>Try again</Button>
          <form method="post" action={SIGN_OUT_PATH}>
            <button
              type="submit"
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-brand-indigo underline underline-offset-2"
            >
              Sign out
            </button>
          </form>
        </div>
      </section>
    </main>
  );
}
