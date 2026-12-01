"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";

type AuthOidcPanelProps = {
  title: string;
  lede: string;
  cta: string;
  ssoHref: string;
  destination?: string | null;
  signedOut?: boolean;
  initialFailure?: string | null;
};

const BUSY = "!cursor-wait !opacity-100";

const PATH = [
  { title: "Agents propose", detail: "A payment request arrives with intent." },
  { title: "Policy decides", detail: "Deterministic rules choose the outcome." },
  { title: "Evidence remains", detail: "The decision and version stay attached." },
] as const;

function Spinner() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4 motion-safe:animate-spin" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="8" cy="8" r="6" opacity="0.3" />
      <path d="M14 8a6 6 0 0 0-6-6" />
    </svg>
  );
}

function KeyMark() {
  return (
    <span className="auth-heroMark" aria-hidden="true">
      <svg viewBox="0 0 24 24" className="auth-heroMarkIcon" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="9.5" cy="9.5" r="4" />
        <path d="M13.2 13.2 20 20M16.5 16.5h3.2v3.2" />
      </svg>
    </span>
  );
}

function SsoArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="auth-ssoArrow h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

/** Organization sign-in sheet — flat mark, short lede, one Continue action. */
export function AuthOidcPanel({
  title,
  lede,
  cta,
  ssoHref,
  destination = null,
  signedOut = false,
  initialFailure = null,
}: AuthOidcPanelProps) {
  const [pending, setPending] = useState(false);

  return (
    <div className="auth-sheet auth-sheet--oidc">
      {signedOut ? (
        <Notice tone="success" className="auth-notice !bg-ok-soft !shadow-none">
          You’re signed out.
        </Notice>
      ) : null}

      <div className="auth-card">
        <header className="auth-sheetHeader">
          <KeyMark />
          <p className="auth-kicker">Payment console</p>
          <h1 className="auth-title">{title}</h1>
          <p className="auth-lede">
            {destination ? (
              <>
                Continue to <strong className="font-semibold text-brand-indigo">{destination}</strong>.
              </>
            ) : (
              lede
            )}
          </p>
        </header>

        {initialFailure ? (
          <Notice tone="danger" className="auth-notice !bg-bad-soft !shadow-none">
            {initialFailure}
          </Notice>
        ) : null}

        <div className="auth-oidcBody">
          <ButtonLink
            href={ssoHref}
            className={`auth-cta auth-cta--primary auth-ssoCta min-h-12 w-full !text-base ${pending ? BUSY : ""}`}
            aria-label={cta}
            aria-busy={pending || undefined}
            onClick={() => setPending(true)}
          >
            {pending ? (
              <>
                <Spinner />
                Continuing…
              </>
            ) : (
              <>
                <span className="auth-ssoCtaLabel">{cta}</span>
                <SsoArrowIcon />
              </>
            )}
          </ButtonLink>
          <p className="auth-softHint">Aegora never sees your password.</p>

          <ol className="auth-path">
            {PATH.map((step) => (
              <li key={step.title} className="auth-pathStep">
                <span className="auth-pathTitle">{step.title}</span>
                <span className="auth-pathDetail">{step.detail}</span>
              </li>
            ))}
          </ol>

          <ul className="auth-assure" aria-label="Decision labels">
            <li>ALLOW</li>
            <li>REVIEW</li>
            <li>BLOCK</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
