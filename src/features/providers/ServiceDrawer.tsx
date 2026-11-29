"use client";

import { useState, type ReactNode } from "react";
import { Button, ButtonLink, Drawer, Monogram, Notice, StatePanel, StatusBadge } from "@/components/ui";
import { getConfirmIntro, getConsequenceCopy } from "./consequenceCopy";
import {
  isRevoked,
  lifecycleDescription,
  lifecycleLabel,
  lifecycleStateKind,
} from "./lifecycleStatus";
import { ProviderReliabilityBlock } from "./ProviderReliabilityBlock";
import { ServiceEditForm, type SaveDetailsResult } from "./ServiceEditForm";
import type { ServicePatch } from "./servicePatch";
import { hasHistory } from "./reliability";
import { hasPrice, isRisky, isUncovered, priceLabel } from "./serviceListing";
import { HEALTH_LABEL, HEALTH_TONE, VERIFICATION_LABEL, VERIFICATION_TONE } from "./statusStyles";
import type { Service } from "./types";

export type DrawerFeedback = { tone: "success" | "warning"; text: string } | null;

/** Plain-language reasons a service needs a second look, shown in words and not only as colour. */
export function attentionReasons(service: Service): string[] {
  const reasons: string[] = [];
  if (service.verification === "UNVERIFIED") {
    reasons.push("Not verified. Policies that require verified providers will refuse it.");
  } else if (service.verification === "PENDING") {
    reasons.push("Verification is still pending. Policies that require verified providers will refuse it.");
  }
  if (service.health !== "HEALTHY") {
    reasons.push(`Service is ${HEALTH_LABEL[service.health].toLowerCase()}, so payments may fail or be slow.`);
  }
  if (isUncovered(service)) {
    reasons.push("No active policy covers this provider or category.");
  }
  return reasons;
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-1 py-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-sm text-brand-muted">{label}</dt>
      <dd className="min-w-0 text-sm font-medium">{children}</dd>
    </div>
  );
}

type ConfirmKind = "PAUSE" | "RESUME" | "RISKY_ALLOW" | null;

function confirmActionPhrase(action: Exclude<ConfirmKind, null>): string {
  if (action === "PAUSE") return "pause";
  if (action === "RESUME") return "resume";
  return "risky allow";
}

type Props = {
  service: Service;
  feedback: DrawerFeedback;
  busy?: boolean;
  demo?: boolean;
  /** Live mode and a role with providers:write. UX only; the backend decides. */
  canEdit?: boolean;
  /** Role with providers:write — show pause/resume/allow footer. UX only; the backend decides. */
  canMutate?: boolean;
  onToggle: (service: Service) => void | Promise<void>;
  onSaveDetails?: (service: Service, patch: ServicePatch) => Promise<SaveDetailsResult>;
  /** Optional change-history section (live mode only). */
  history?: ReactNode;
  onClose: () => void;
};

/** Details for one service and the pause / resume / allow action. Mount per service (key by id) so the confirm step resets. */
export function ServiceDrawer({
  service,
  feedback,
  busy = false,
  demo = false,
  canEdit = false,
  canMutate = false,
  onToggle,
  onSaveDetails,
  history,
  onClose,
}: Props) {
  const [confirming, setConfirming] = useState<ConfirmKind>(null);
  const [editing, setEditing] = useState(false);
  const reasons = attentionReasons(service);
  const risky = isRisky(service);
  const revoked = isRevoked(service);

  const act = () => {
    if (revoked) return;
    if (service.allowed) {
      if (confirming !== "PAUSE") {
        setConfirming("PAUSE");
        return;
      }
      setConfirming(null);
      onToggle(service);
      return;
    }
    if (risky) {
      if (confirming !== "RISKY_ALLOW") {
        setConfirming("RISKY_ALLOW");
        return;
      }
      setConfirming(null);
      onToggle(service);
      return;
    }
    if (confirming !== "RESUME") {
      setConfirming("RESUME");
      return;
    }
    setConfirming(null);
    onToggle(service);
  };

  const saveDetails = async (target: Service, patch: ServicePatch): Promise<SaveDetailsResult> => {
    if (!onSaveDetails) return { ok: false, text: "Editing is not available here." };
    const result = await onSaveDetails(target, patch);
    if (result.ok) setEditing(false);
    return result;
  };

  return (
    <Drawer label={`${service.providerName} ${service.name}`} onRequestClose={onClose} onClosed={onClose}>
      <div className="flex min-h-full flex-col">
        <div className="flex-1 space-y-6 p-5 sm:p-8">
          <div className="flex justify-end">
            <Button variant="secondary" onClick={onClose}>
              Close
            </Button>
          </div>

          {feedback ? <Notice tone={feedback.tone}>{feedback.text}</Notice> : null}

          <header className="space-y-5">
            <div className="flex items-center gap-4">
              <Monogram name={service.providerName} size="lg" />
              <div className="min-w-0">
                <h2 className="font-display text-2xl font-bold tracking-tight break-words text-brand-indigo">
                  {service.name}
                </h2>
                <p className="text-sm text-brand-muted">
                  {service.providerName} · {service.category}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-white p-5 shadow-[0_1px_2px_#192b7814]">
              <p className="font-display text-4xl font-bold tracking-tight text-brand-indigo tabular-nums">
                {priceLabel(service)}
              </p>
              <p className="mt-1 text-sm text-brand-muted">
                {hasPrice(service) ? `per call on ${service.network}` : `Price not listed, on ${service.network}`}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <StatusBadge tone={VERIFICATION_TONE[service.verification]}>{VERIFICATION_LABEL[service.verification]}</StatusBadge>
                <StatusBadge tone={HEALTH_TONE[service.health]}>{HEALTH_LABEL[service.health]}</StatusBadge>
              </div>
            </div>

            <StatePanel
              kind={lifecycleStateKind(service)}
              title={lifecycleLabel(service)}
              description={lifecycleDescription(service)}
            />
          </header>

          {reasons.length > 0 ? (
            <div className="rounded-2xl bg-warn-soft p-4 text-sm text-warn-ink">
              <p className="font-semibold">Before you rely on this</p>
              <ul className="mt-1.5 list-disc space-y-1 pl-5">
                {reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <ProviderReliabilityBlock providerName={service.providerName} reliability={service.reliability} />

          <dl className="divide-y divide-ink/5">
            <Detail label="Provider">{service.providerName}</Detail>
            <Detail label="Network">{service.network}</Detail>
            <Detail label="Asset">{service.asset}</Detail>
            <Detail label="Success rate">
              {hasHistory(service.reliability) ? (
                <span className="tabular-nums">{service.successRate}</span>
              ) : (
                <span className="text-brand-muted">Not measured yet</span>
              )}
            </Detail>
            <Detail label="Policy coverage">
              {service.coveredByPolicy === undefined
                ? "Decided per payment by each agent's Spending rules"
                : service.coveredByPolicy
                  ? "Covered by an active policy"
                  : "Not covered by any active policy"}
            </Detail>
            <Detail label="Endpoint">
              <span className="font-mono text-xs break-all">{service.endpoint}</span>
            </Detail>
          </dl>

          {canEdit && onSaveDetails ? (
            editing ? (
              <ServiceEditForm service={service} onSave={saveDetails} onCancel={() => setEditing(false)} />
            ) : (
              <Button variant="secondary" onClick={() => setEditing(true)}>
                Edit details
              </Button>
            )
          ) : null}

          {history ?? null}

          <ButtonLink
            variant="secondary"
            href={`/transactions?q=${encodeURIComponent(service.providerName)}`}
          >
            Search payments for {service.providerName}
          </ButtonLink>
        </div>

        {canMutate && !revoked ? (
          <footer
            className={`bg-brand-pearl/90 px-5 py-4 sm:px-8 ${
              confirming ? "" : "sticky bottom-0 shadow-[0_-14px_28px_-18px_#192b784d] backdrop-blur-md"
            }`}
          >
            {confirming ? (
              <div
                role="group"
                aria-label={`Confirm ${confirmActionPhrase(confirming)} for ${service.providerName}`}
                className="space-y-3 rounded-2xl bg-warn-soft p-4 text-sm text-warn-ink"
              >
                <p className="font-semibold">{getConfirmIntro({ demo, action: confirming })}</p>
                <p>
                  {service.providerName} · {service.name}
                  {hasPrice(service) ? ` at ${priceLabel(service)}` : ""} on {service.network}.
                </p>
                <p>{getConsequenceCopy({ demo, action: confirming })}</p>
                {confirming === "RISKY_ALLOW" ? (
                  <p>
                    {service.verification !== "VERIFIED" ? "This provider is not verified. " : ""}
                    {service.health !== "HEALTHY" ? `Its service is ${HEALTH_LABEL[service.health].toLowerCase()}. ` : ""}
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <Button onClick={act} disabled={busy}>
                    {busy
                      ? "Saving…"
                      : confirming === "PAUSE"
                        ? "Pause service"
                        : confirming === "RESUME"
                          ? "Resume service"
                          : "Allow anyway"}
                  </Button>
                  <Button variant="secondary" onClick={() => setConfirming(null)} disabled={busy}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                variant={service.allowed ? "danger" : "primary"}
                className="w-full"
                onClick={act}
                disabled={busy}
                aria-label={`${service.allowed ? "Pause" : risky ? "Review and allow" : "Resume"} ${service.providerName} ${service.name}`}
              >
                {busy
                  ? "Saving…"
                  : service.allowed
                    ? "Pause service"
                    : risky
                      ? "Review and allow…"
                      : "Resume service"}
              </Button>
            )}
          </footer>
        ) : null}
      </div>
    </Drawer>
  );
}