"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { TrustLockIcon } from "./authGuideIcons";
import { AuthStatusFlash } from "./AuthStatusFlash";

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

function Spinner() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="h-4 w-4 motion-safe:animate-spin" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <circle cx="8" cy="8" r="6" opacity="0.3" />
      <path d="M14 8a6 6 0 0 0-6-6" />
    </svg>
  );
}

function SsoArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="auth-ssoArrow h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

/** Organization sign-in sheet — typographic, one action, no feature list. */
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
      <AuthStatusFlash signedOut={signedOut} />

      <div className="auth-card">
        <header className="auth-sheetHeader">
          <h1 className="auth-title">{title}</h1>
          <span className="auth-sheetRule" aria-hidden="true" />
          <p className="auth-lede">
            {destination ? (
              <>
                After signing in you will continue to{" "}
                <strong className="font-semibold text-brand-indigo">{destination}</strong>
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
            className={`auth-cta auth-cta--primary auth-ssoCta w-full ${pending ? BUSY : ""}`}
            aria-label={cta}
            aria-busy={pending || undefined}
            onClick={() => setPending(true)}
          >
            {pending ? (
              <>
                <Spinner />
                <span className="auth-ssoCtaLabel">Redirecting…</span>
              </>
            ) : (
              <>
                <span className="auth-ssoCtaLabel">{cta}</span>
                <span className="auth-ssoOrb" aria-hidden="true">
                  <SsoArrowIcon />
                </span>
              </>
            )}
          </ButtonLink>
          <div className="auth-oidcTrust">
            <p className="auth-softHint">
              <TrustLockIcon />
              <span>Aegora never receives your password</span>
            </p>
            <p className="auth-oidcFootnote">Policy decides every payment after you return</p>
          </div>
        </div>
      </div>
    </div>
  );
}
