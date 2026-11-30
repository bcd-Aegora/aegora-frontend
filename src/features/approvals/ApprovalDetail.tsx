import type { FormEvent, ReactNode } from "react";
import { Button, DecisionBadge, Field } from "@/components/ui";
import { REASON_COPY } from "@/lib/domain/decision";
import { formatAmount, formatUtc } from "@/lib/format";
import { getConfirmIntro, getConsequenceCopy } from "./consequenceCopy";
import { ExpiryCountdown } from "./ExpiryCountdown";
import { requestWindow } from "./requestWindow";
import { whyLine } from "./whyLine";
import type { ApprovalRequest } from "./types";

export type PendingDecision = { id: string; kind: "APPROVED" | "REJECTED" };

type Props = {
  item: ApprovalRequest;
  /** Set while the reviewer is confirming approve or reject for this item. */
  active: PendingDecision | null;
  note: string;
  noteError: string | null;
  submitting: boolean;
  /** UX only — backend still enforces approvals:decide. */
  canDecide?: boolean;
  demo?: boolean;
  onNoteChange: (value: string) => void;
  onBegin: (kind: "APPROVED" | "REJECTED") => void;
  onCancel: () => void;
  onConfirm: (event: FormEvent<HTMLFormElement>) => void;
};

const initial = (name: string) => name.trim().charAt(0).toUpperCase() || "?";

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-[0.68rem] font-semibold tracking-[0.08em] text-brand-muted uppercase">{children}</p>
  );
}

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-xs font-medium text-brand-indigo shadow-[0_1px_2px_#192b7814]">
      {children}
    </span>
  );
}

function Ledger({ rows }: { rows: readonly { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-2 rounded-xl bg-white/70 p-3.5 text-sm ring-1 ring-transparent ring-inset sm:grid-cols-2">
      {rows.map((row) => (
        <div key={row.label} className="min-w-0">
          <dt className="text-xs text-brand-muted">{row.label}</dt>
          <dd className="font-semibold break-words tabular-nums">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Right column: amount, provider, policy, reasons and the approve / reject confirmation. */
export function ApprovalDetail({
  item,
  active,
  note,
  noteError,
  submitting,
  canDecide = true,
  demo = false,
  onNoteChange,
  onBegin,
  onCancel,
  onConfirm,
}: Props) {
  const amount = formatAmount(item.amount, item.asset);

  return (
    <article
      id="approval-detail"
      key={item.id}
      aria-label={`${item.agentName} wants to pay ${item.providerName}`}
      // clip, not hidden: hidden makes this card the scroll container and stops the footer sticking.
      className="rise scroll-mt-24 glass-strong opal-edge flex flex-col overflow-clip rounded-[1.35rem]"
    >
      <header className="bg-brand-pearl p-5 text-brand-indigo sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <DecisionBadge decision="REVIEW" />
            <span className="text-xs text-brand-muted">Requested {formatUtc(item.requestedAt)}</span>
          </div>
          <span className="rounded-md bg-white px-2 py-1 font-mono text-[0.7rem] tracking-wide text-brand-muted shadow-[0_1px_2px_#192b7814]">
            {item.id}
          </span>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="inline-flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="grid h-9 w-9 place-items-center rounded-full bg-white font-display text-sm font-bold shadow-[0_1px_2px_#192b7814]"
            >
              {initial(item.agentName)}
            </span>
            <span className="text-base font-semibold">{item.agentName}</span>
          </span>
          <svg aria-hidden="true" viewBox="0 0 24 12" className="h-3 w-6 text-brand-muted" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1 6h21M17 1.5 22 6l-5 4.5" />
          </svg>
          <span className="inline-flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="grid h-9 w-9 place-items-center rounded-full bg-[var(--brand-cyan)]/20 font-display text-sm font-bold ring-1 ring-[var(--brand-cyan)]/50 ring-inset"
            >
              {initial(item.providerName)}
            </span>
            <span className="text-base font-semibold">{item.providerName}</span>
            <span className="text-xs font-medium text-brand-muted">{item.providerVerified ? "(verified)" : "(not verified)"}</span>
          </span>
        </div>
        <h2 className="sr-only">
          {item.agentName} wants to pay {item.providerName}
        </h2>
        <p className="mt-1.5 text-sm text-brand-muted">{item.serviceName}</p>
        <p className="mt-1 text-sm font-medium text-brand-indigo">{whyLine(item)}</p>

        <p className="mt-6 font-display text-5xl leading-none font-bold tracking-tight tabular-nums sm:text-7xl">
          {item.amount}
          <span className="ml-2.5 text-xl font-semibold text-brand-muted sm:text-3xl">{item.asset}</span>
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          <Chip>{item.network}</Chip>
          <Chip>Policy v{item.policyVersion}</Chip>
          <Chip>{requestWindow(item)} window</Chip>
        </div>
      </header>

      <div className="min-h-0 flex-1 space-y-6 p-5 sm:p-8">
        <section aria-label="Payment details" className="space-y-3">
          <Eyebrow>Payment</Eyebrow>
          <dl className="grid gap-px overflow-hidden rounded-xl bg-brand-indigo/10 ring-1 ring-transparent sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: "Network", value: item.network },
              {
                label: "Provider",
                value: `${item.providerName}${item.providerVerified ? " · verified" : " · not verified"}`,
              },
              { label: "Recipient", value: item.recipient, mono: true },
              { label: "Policy version", value: `v${item.policyVersion}` },
              { label: "Expires", value: <ExpiryCountdown expiresAt={item.expiresAt} withTime /> },
              { label: "Reference", value: item.id, mono: true },
            ].map((fact) => (
              <div key={fact.label} className="min-w-0 bg-white px-4 py-3">
                <dt className="text-xs text-brand-muted">{fact.label}</dt>
                <dd className={`mt-0.5 text-sm font-semibold break-words tabular-nums ${fact.mono ? "font-mono" : ""}`}>
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-label="Why this needs review" className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-brand-pearl p-4 ring-1 ring-transparent ring-inset">
            <Eyebrow>Why review</Eyebrow>
            <ul className="mt-2 grid gap-1.5 text-sm">
              {item.reasonCodes.map((code) => (
                <li key={code} className="flex gap-2">
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-brand-indigo" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="8" cy="8" r="6" />
                    <path d="M8 7.5v3.5M8 5h.01" />
                  </svg>
                  {REASON_COPY[code]}
                </li>
              ))}
            </ul>
          </div>
          <div
            className={`rounded-xl p-4 ring-1 ring-inset ${
              item.riskFlags.length === 0 ? "bg-brand-pearl ring-transparent" : "bg-warn-soft/60 ring-transparent"
            }`}
          >
            <Eyebrow>Risk flags</Eyebrow>
            {item.riskFlags.length === 0 ? (
              <p className="mt-2 text-sm">None raised.</p>
            ) : (
              <ul className="mt-2 grid gap-1.5 text-sm text-warn-ink">
                {item.riskFlags.map((flag) => (
                  <li key={flag} className="flex gap-2">
                    <svg aria-hidden="true" viewBox="0 0 16 16" className="mt-0.5 h-4 w-4 shrink-0 text-warn" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M8 2.5 14 13H2L8 2.5Z" />
                      <path d="M8 6.5v3M8 11.5h.01" />
                    </svg>
                    {flag}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Pin only the two choices. The confirm form is tall enough to hide its amount if pinned. */}
      <footer
        className={`bg-brand-pearl/90 px-5 py-4 shadow-[0_-14px_28px_-18px_#192b784d] backdrop-blur-md sm:px-8 ${
          active ? "" : "sm:sticky sm:bottom-0"
        }`}
      >
        {active ? (
          <form
            onSubmit={onConfirm}
            noValidate
            className={`grid gap-4 rounded-2xl border p-4 sm:p-5 ${
              active.kind === "APPROVED" ? "border-transparent bg-ok-soft/60" : "border-transparent bg-bad-soft/60"
            }`}
          >
            <div>
              <p className="font-display text-lg font-semibold tracking-tight">
                {active.kind === "APPROVED"
                  ? `Approve ${amount} to ${item.providerName}?`
                  : `Reject ${amount} to ${item.providerName}?`}
              </p>
              <p className="mt-1 text-sm">
                {getConfirmIntro({ demo, policyVersion: item.policyVersion, decision: active.kind })}
              </p>
            </div>
            <Ledger
              rows={[
                { label: "Amount", value: amount },
                { label: "Network", value: item.network },
                { label: "Provider", value: `${item.providerName}${item.providerVerified ? " · verified" : " · not verified"}` },
                {
                  label: "Consequence",
                  value: getConsequenceCopy({
                    demo,
                    policyVersion: item.policyVersion,
                    decision: active.kind,
                  }),
                },
              ]}
            />
            <Field
              label={active.kind === "APPROVED" ? "Note (optional)" : "Reason (required)"}
              value={note}
              onChange={(event) => onNoteChange(event.target.value)}
              error={noteError}
              autoComplete="off"
              autoFocus
            />
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" variant={active.kind === "APPROVED" ? "approve" : "dangerSolid"} disabled={submitting}>
                {submitting
                  ? "Recording…"
                  : active.kind === "APPROVED"
                    ? "Confirm approval"
                    : "Confirm rejection"}
              </Button>
              <Button variant="secondary" onClick={onCancel} disabled={submitting}>
                Cancel
              </Button>
              <span className="ml-1 hidden items-center gap-1.5 text-xs text-brand-muted sm:inline-flex" aria-hidden="true">
                <kbd className="kbd">Esc</kbd> to cancel
              </span>
            </div>
          </form>
        ) : canDecide ? (
          <section aria-label="Decide" className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-3 rounded-2xl border border-transparent bg-ok-soft/50 p-4">
              <p className="flex-1 text-sm text-ok-ink">
                <strong>If you approve:</strong>{" "}
                {getConsequenceCopy({ demo, policyVersion: item.policyVersion, decision: "APPROVED" })}
              </p>
              <Button
                variant="approve"
                className="w-full"
                aria-label={`Approve ${amount} to ${item.providerName}`}
                onClick={() => onBegin("APPROVED")}
                aria-keyshortcuts="A"
              >
                Approve…
                <kbd className="kbd hidden !border-transparent !bg-white/15 !text-white sm:inline-grid" aria-hidden="true">A</kbd>
              </Button>
            </div>
            <div className="flex flex-col gap-3 rounded-2xl border border-transparent bg-bad-soft/50 p-4">
              <p className="flex-1 text-sm text-bad-ink">
                <strong>If you reject:</strong>{" "}
                {getConsequenceCopy({ demo, policyVersion: item.policyVersion, decision: "REJECTED" })} A reason is
                required.
              </p>
              <Button
                variant="danger"
                className="w-full"
                aria-label={`Reject ${amount} to ${item.providerName}`}
                onClick={() => onBegin("REJECTED")}
                aria-keyshortcuts="R"
              >
                Reject…
                <kbd className="kbd hidden sm:inline-grid" aria-hidden="true">R</kbd>
              </Button>
            </div>
          </section>
        ) : (
          <p className="rounded-xl bg-brand-pearl p-4 text-sm text-brand-muted ring-1 ring-transparent ring-inset">
            Your demo role can inspect this request but cannot approve or reject it.
          </p>
        )}
      </footer>
    </article>
  );
}
