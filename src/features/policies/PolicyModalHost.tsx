"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ApiClient } from "@/lib/api/client";
import { describeApiError } from "@/lib/api/describeApiError";
import type { ApiPolicyRules } from "@/lib/api/types";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { shortHash } from "@/lib/format";
import {
  DEFAULT_DISPLAY_LIMITS,
  defaultApiRules,
  displayRulesToApiRules,
  mergeDisplayIntoApiRules,
} from "./mapApiPolicy";
import { PolicyModal, type ModalFeedback } from "./PolicyModal";
import { applyDraft, validate, type Draft, type DraftErrors } from "./policyDraft";
import type { RowState } from "./policyListing";
import { LIMITS, publishWasRejected } from "./policyReview";
import { velocityDraftValue } from "./velocity";
import type { AgentPolicy, PolicyVersion } from "./types";

export type PolicyModalHostProps = {
  workspaceId: string;
  role: SessionRole;
  /** The agent whose modal is open; null means closed. */
  policy: AgentPolicy | null;
  /** Load state of the open agent's rules, if not loaded. */
  state?: RowState;
  /** Last API rules known for the open agent; new versions are merged onto them so allowlists survive. */
  basedOn?: ApiPolicyRules | null;
  /** Turning this on (or opening another agent while on) starts a fresh draft from the active version. */
  editing: boolean;
  /** Just-created agent: first-budget framing in the modal. */
  firstRules?: boolean;
  onEditingChange: (editing: boolean) => void;
  onClose: () => void;
  /** A version is now active. `apiRules` is what the API saved; null in demo mode. */
  onPublished: (agentId: string, version: PolicyVersion, apiRules: ApiPolicyRules | null) => void;
  /** Reload one agent's rules: "Try again", and after a publish whose outcome is unknown. */
  onRetry: (agentId: string) => void;
};

/** A message about one agent, so a late result never appears in another agent's panel. */
type Feedback = (NonNullable<ModalFeedback> & { agentId: string }) | null;

const EMPTY_DRAFT: Draft = { dailyBudget: "", perTxMax: "", approvalThreshold: "", velocity: "" };

function initialDraft(policy: AgentPolicy): Draft {
  const current = policy.versions[0].rules;
  const isFirst = policy.versions[0].version === 0;
  return {
    dailyBudget: isFirst ? DEFAULT_DISPLAY_LIMITS.dailyBudget : current.dailyBudget,
    perTxMax: isFirst ? DEFAULT_DISPLAY_LIMITS.perTxMax : current.perTxMax,
    approvalThreshold: isFirst ? DEFAULT_DISPLAY_LIMITS.approvalThreshold : current.approvalThreshold,
    velocity: isFirst ? String(DEFAULT_DISPLAY_LIMITS.velocity) : velocityDraftValue(current.velocityLimitPerHour),
  };
}

/**
 * Owns the draft, validation, publish and its feedback for one open agent at a time. Keep it mounted
 * while the page is: a publish can finish after its modal has closed, and `closedFeedback` is that result.
 */
export function usePolicyModalHost({
  workspaceId,
  role,
  policy,
  state,
  basedOn,
  editing,
  firstRules = false,
  onEditingChange,
  onClose,
  onPublished,
  onRetry,
}: PolicyModalHostProps): {
  modal: ReactNode;
  /** A result to show outside the modal because no modal is open. */
  closedFeedback: ModalFeedback;
  /** Drops every pending message, e.g. when the page reloads its agents. */
  resetFeedback: () => void;
} {
  const api = useMemo(() => new ApiClient({ workspaceId }), [workspaceId]);
  const live = api.isConfigured();
  const canWrite = can(role, WorkspacePermissions.POLICIES_WRITE);

  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  /** What the form opened with, so closing can tell whether there is anything to lose. */
  const [baseline, setBaseline] = useState<Draft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<DraftErrors>({});
  const [feedback, setFeedback] = useState<Feedback>(null);
  /** Agents with a publish in flight. */
  const [busyIds, setBusyIds] = useState<readonly string[]>([]);

  const openId = policy?.agentId ?? null;
  /** The open agent, readable by a publish that finishes after the modal has changed. */
  const openIdRef = useRef(openId);
  useEffect(() => {
    openIdRef.current = openId;
  }, [openId]);

  /** Drops the message about one agent, leaving a result still waiting to be read for another. */
  const clearFeedback = (agentId: string | null) =>
    setFeedback((current) => (current?.agentId === agentId ? null : current));
  const resetFeedback = useCallback(() => setFeedback(null), []);

  // Opening, closing and starting an edit are parent-controlled; follow them during render so the
  // form never paints with another agent's draft.
  const [seen, setSeen] = useState({ openId, editing });
  if (seen.openId !== openId || seen.editing !== editing) {
    const agentChanged = seen.openId !== openId;
    const startedEditing = editing && (agentChanged || !seen.editing);
    setSeen({ openId, editing });
    if (agentChanged) {
      setErrors({});
      // Opening another agent: drop leftover closed-feedback from a previous one. Closing
      // (openId null) keeps feedback so the page can show `closedFeedback`.
      if (openId) {
        setFeedback((current) => (current && current.agentId !== openId ? null : current));
      }
    }
    if (startedEditing && policy) {
      const initial = initialDraft(policy);
      setDraft(initial);
      setBaseline(initial);
      setErrors({});
      clearFeedback(policy.agentId);
    }
  }

  const dirty = editing && LIMITS.some(({ key }) => draft[key] !== baseline[key]);

  const validateDraft = () => {
    const found = validate(draft);
    setErrors(found);
    return Object.keys(found).length === 0;
  };

  /** The API rules a new version is built on: the review shows them and the publish sends them. */
  const rulesToBuildOn = (target: AgentPolicy): ApiPolicyRules => {
    const latest = target.versions[0];
    return (
      basedOn ?? (latest.version === 0 ? defaultApiRules() : displayRulesToApiRules(latest.rules))
    );
  };

  /** Shows a publish result, and closes the form only if it still belongs to the published agent. */
  const settle = (agentId: string, result: NonNullable<ModalFeedback>) => {
    if (openIdRef.current === agentId) onEditingChange(false);
    setFeedback({ ...result, agentId });
  };

  const publish = async (target: AgentPolicy) => {
    if (!validateDraft()) return;
    // A message from an earlier attempt must not read as the result of this one.
    clearFeedback(target.agentId);

    const latest = target.versions[0];
    const isFirst = latest.version === 0;

    if (!live) {
      const next: PolicyVersion = {
        version: latest.version + 1,
        status: "ACTIVE",
        publishedAt: new Date().toISOString(),
        publishedBy: "you (demo)",
        hash: "pending — computed by the backend",
        anchored: false,
        note: "Published from the console (demo).",
        rules: applyDraft(latest.rules, draft),
      };
      onPublished(target.agentId, next, null);
      settle(target.agentId, {
        tone: "success",
        text: `${target.agentName}: version ${next.version} is now active (local demo only).`,
      });
      return;
    }

    const rules = mergeDisplayIntoApiRules(rulesToBuildOn(target), draft);

    try {
      setBusyIds((current) => [...current, target.agentId]);
      const created = await api.createPolicy(target.agentId, rules);
      const nextVersion: PolicyVersion = {
        version: created.version,
        status: "ACTIVE",
        publishedAt: created.createdAt,
        publishedBy: created.createdBySubject,
        hash: created.policyHash,
        anchored: false,
        note: isFirst
          ? "First policy published via API."
          : `Published version ${created.version} via API.`,
        rules: applyDraft(latest.rules, draft),
      };
      onPublished(target.agentId, nextVersion, created.rules);
      settle(target.agentId, {
        tone: "success",
        text: `${target.agentName}: version ${created.version} is active. Hash ${shortHash(created.policyHash)}.`,
      });
    } catch (error) {
      if (publishWasRejected(error)) {
        // The form stays open with what was typed.
        const failure = describeApiError(error, { mode: "saving", subject: "spending rules" });
        setFeedback({
          agentId: target.agentId,
          tone: failure.tone,
          text: `${target.agentName}: ${failure.text} The active version is unchanged.`,
        });
      } else {
        // Publishing again could create a second version, so close the form and read what is saved.
        settle(target.agentId, {
          tone: "warning",
          text: `${target.agentName}: the publish could not be confirmed, so the new version may or may not be saved. The rules are being reloaded; check the active version before you publish again.`,
        });
        onRetry(target.agentId);
      }
    } finally {
      setBusyIds((current) => current.filter((id) => id !== target.agentId));
    }
  };

  const modal = policy ? (
    <PolicyModal
      key={policy.agentId}
      workspaceId={workspaceId}
      policy={policy}
      state={state}
      canWrite={canWrite}
      basedOn={live ? rulesToBuildOn(policy) : null}
      busy={busyIds.includes(policy.agentId)}
      editing={editing}
      draft={draft}
      errors={errors}
      dirty={dirty}
      feedback={feedback?.agentId === policy.agentId ? feedback : null}
      firstRules={firstRules}
      onStartEdit={() => onEditingChange(true)}
      onCancelEdit={() => onEditingChange(false)}
      onDraftChange={setDraft}
      onValidate={validateDraft}
      onPublish={() => void publish(policy)}
      onRetry={() => onRetry(policy.agentId)}
      onClose={onClose}
    />
  ) : null;

  const closedFeedback: ModalFeedback =
    feedback && !policy ? { tone: feedback.tone, text: feedback.text } : null;

  return { modal, closedFeedback, resetFeedback };
}

/** The modal alone, for pages that show no result once it closes. Use the hook to also get `closedFeedback`. */
export function PolicyModalHost(props: PolicyModalHostProps) {
  return <>{usePolicyModalHost(props).modal}</>;
}
