"use client";

import { MailCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { SIGN_OUT_PATH } from "@/lib/auth/sign-out";
import { SetupFrame } from "./SetupFrame";
import { SpinnerIcon } from "./setupIcons";
import { SetupHeroMark } from "./setupVisuals";

/**
 * Re-check this often while the tab is visible. The API caches each person's IdP answer for 15s
 * to respect the IdP's per-user rate limit, so checking faster would not be fresher.
 */
const AUTO_CHECK_MS = 20_000;
/** How long "Checking…" shows before saying the email is still unverified. */
const CHECK_FEEDBACK_MS = 1_500;

type Props = { email: string };

/**
 * Signed in, but the identity provider has not confirmed the email. Invites only bind to a
 * verified address, so nothing else in the console is offered until it is. Each check re-renders
 * the server page, which asks `GET /v1/me`; once verified, the page sends the person on.
 */
export function VerifyEmailStep({ email }: Props) {
  const router = useRouter();
  const feedbackTimerRef = useRef<number | null>(null);
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    // Coming back from the inbox tab is the likeliest moment the link was just clicked.
    const checkIfVisible = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const interval = window.setInterval(checkIfVisible, AUTO_CHECK_MS);
    document.addEventListener("visibilitychange", checkIfVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", checkIfVisible);
      if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    };
  }, [router]);

  function handleCheck() {
    if (checking) return;
    setChecking(true);
    setNote(null);
    router.refresh();
    if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
    // Still on this page after the refresh means the IdP has not confirmed the email yet.
    feedbackTimerRef.current = window.setTimeout(() => {
      setChecking(false);
      setNote(
        `${email} is not verified yet. If you just clicked the link, give it a few seconds and check again.`,
      );
    }, CHECK_FEEDBACK_MS);
  }

  return (
    <SetupFrame email={email} roleLine="Email not verified" workspaceName="">
      <header>
        <SetupHeroMark icon={MailCheck} />
        <h1 className="font-display text-[1.85rem] font-semibold leading-[1.08] tracking-[-0.025em] text-ink sm:text-[2.25rem]">
          Verify your email
        </h1>
        <p className="mt-2.5 max-w-[52ch] text-pretty text-sm leading-relaxed text-brand-muted sm:text-[0.95rem]">
          We sent a verification link to <span className="break-all font-semibold text-ink">{email}</span>. Open it,
          then come back here. Workspace invites sent to this address appear once it is verified.
        </p>
      </header>

      <section aria-labelledby="verify-email-heading" className="glass-strong mt-6 rounded-[22px] p-5 sm:p-7">
        <h2 id="verify-email-heading" className="text-sm font-semibold text-ink">
          Clicked the link?
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-brand-muted">
          This page checks again on its own every few seconds while it is open. Can&apos;t find the email? Look in
          spam, or sign in with a different account.
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          <Button
            variant="primary"
            type="button"
            disabled={checking}
            aria-busy={checking || undefined}
            onClick={handleCheck}
            className="min-h-11"
          >
            {checking ? (
              <>
                <SpinnerIcon />
                Checking…
              </>
            ) : (
              "I've verified my email"
            )}
          </Button>
          <form method="post" action={SIGN_OUT_PATH}>
            <Button variant="secondary" type="submit" className="min-h-11">
              Use another account
            </Button>
          </form>
        </div>

        {note ? (
          <p role="status" className="mt-3.5 text-xs leading-relaxed text-brand-muted">
            {note}
          </p>
        ) : null}
      </section>
    </SetupFrame>
  );
}
