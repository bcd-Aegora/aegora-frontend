"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { Button, EmptyState, Notice, PageHeader, StatusBadge, Term } from "@/components/ui";
import { ApiClient } from "@/lib/api/client";
import { describeApiError, type ApiFailure } from "@/lib/api/describeApiError";
import type { ApiPolicyRules } from "@/lib/api/types";
import { can, WorkspacePermissions } from "@/lib/auth/permissions";
import type { SessionRole } from "@/lib/auth/types";
import { shortHash } from "@/lib/format";
import {
  DEFAULT_DISPLAY_LIMITS,
  defaultApiRules,
  displayRulesToApiRules,
  emptyAgentPolicy,
  mapAgentPolicies,
  mergeDisplayIntoApiRules,
} from "./mapApiPolicy";
import { INITIAL_POLICIES } from "./mockPolicies";
import { PolicyCard } from "./PolicyCard";
import {
  applyDraft,
  validate,
  withPublishedVersion,
  type Draft,
  type DraftErrors,
} from "./policyDraft";
import type { AgentPolicy, PolicyVersion } from "./types";

type Feedback = { tone: "success" | "danger" | "info" | "warning"; text: string } | null;

export function PoliciesPage({
  workspaceId = "ws_demo",
  role = "owner",
}: {
  workspaceId?: string;
  role?: SessionRole;
}) {
  const api = useMemo(
    () =>
      new ApiClient({ workspaceId }),
    [workspaceId],
  );
  const live = api.isConfigured();
  const canWrite = can(role, WorkspacePermissions.POLICIES_WRITE);

  const [policies, setPolicies] = useState<AgentPolicy[]>(live ? [] : INITIAL_POLICIES);
  /** Last known API rules per agent — used to preserve allowlists on publish. */
  const [apiRulesByAgent, setApiRulesByAgent] = useState<Record<string, ApiPolicyRules>>({});
  const [loading, setLoading] = useState(live);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft>({
    dailyBudget: "",
    perTxMax: "",
    approvalThreshold: "",
  });
  const [errors, setErrors] = useState<DraftErrors>({});
  const [feedback, setFeedback] = useState<Feedback>(null);
  // A failed load must not render as "No policies yet": the real state is unknown.
  const [loadFailure, setLoadFailure] = useState<ApiFailure | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!live) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        await api.bootstrapDemo();
        const agents = await api.listAgents();
        const next: AgentPolicy[] = [];
        const rulesMap: Record<string, ApiPolicyRules> = {};
        for (const agent of agents) {
          const rows = await api.listPolicies(agent.id);
          const mapped = mapAgentPolicies(agent, rows);
          if (mapped) {
            next.push(mapped);
            const active = rows.find((row) => row.status === "ACTIVE") ?? rows[0];
            if (active) rulesMap[agent.id] = active.rules;
          } else {
            next.push(emptyAgentPolicy(agent));
          }
        }
        if (!cancelled) {
          setPolicies(next);
          setApiRulesByAgent(rulesMap);
          setFeedback(null);
          setLoadFailure(null);
        }
      } catch (error) {
        if (!cancelled) {
          setPolicies([]);
          setLoadFailure(describeApiError(error, { mode: "loading", subject: "policies" }));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [api, live, reloadKey]);

  const startEdit = (policy: AgentPolicy) => {
    const current = policy.versions[0].rules;
    const isFirst = policy.versions[0].version === 0;
    setDraft({
      dailyBudget: isFirst ? DEFAULT_DISPLAY_LIMITS.dailyBudget : current.dailyBudget,
      perTxMax: isFirst ? DEFAULT_DISPLAY_LIMITS.perTxMax : current.perTxMax,
      approvalThreshold: isFirst
        ? DEFAULT_DISPLAY_LIMITS.approvalThreshold
        : current.approvalThreshold,
    });
    setErrors({});
    setFeedback(null);
    setEditing(policy.agentId);
  };

  const publish = async (event: FormEvent<HTMLFormElement>, policy: AgentPolicy) => {
    event.preventDefault();
    const found = validate(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    const latest = policy.versions[0];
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
      setPolicies((current) => withPublishedVersion(current, policy.agentId, next));
      setEditing(null);
      setFeedback({
        tone: "success",
        text: `${policy.agentName}: version ${next.version} is now active (local demo only).`,
      });
      return;
    }

    const previousRules =
      apiRulesByAgent[policy.agentId] ??
      (isFirst ? defaultApiRules() : displayRulesToApiRules(latest.rules));
    const rules = mergeDisplayIntoApiRules(previousRules, draft);

    try {
      setBusyId(policy.agentId);
      const created = await api.createPolicy(policy.agentId, rules);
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
      setPolicies((current) => withPublishedVersion(current, policy.agentId, nextVersion));
      setApiRulesByAgent((current) => ({
        ...current,
        [policy.agentId]: created.rules,
      }));
      setEditing(null);
      setFeedback({
        tone: "success",
        text: `${policy.agentName}: version ${created.version} is active. Hash ${shortHash(created.policyHash)}.`,
      });
    } catch (error) {
      const failure = describeApiError(error, { mode: "saving", subject: "policies" });
      setFeedback({
        tone: failure.tone,
        text: `${failure.text} The active policy version is unchanged.`,
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="space-y-6">
      <PageHeader
        title="Policies"
        description={
          <>
            A <Term id="policy" /> is the spending rules for one agent. Every change is saved as a new{" "}
            <Term id="policy-version" />, never edited in place.
          </>
        }
        next="Check the strip to see where a payment lands, then publish a new version if a limit is wrong."
        eyebrow={
          <StatusBadge tone={live ? "success" : "neutral"}>
            {live ? "Live API" : "Demo data · changes are not saved"}
          </StatusBadge>
        }
      />

      <div className="min-h-5" aria-live="polite">
        {!canWrite ? (
          <Notice tone="warning">
            Your current demo role can view policies but cannot publish new versions. Switch to Owner
            or Finance admin. The API still rejects unauthorized writes.
          </Notice>
        ) : null}
        {loading ? <Notice tone="info">Loading policies from API…</Notice> : null}
        {feedback ? <Notice tone={feedback.tone}>{feedback.text}</Notice> : null}
        {loadFailure && !loading ? (
          <Notice tone={loadFailure.tone}>
            <p>{loadFailure.text}</p>
            {loadFailure.retryable ? (
              <Button variant="secondary" className="mt-2" onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </Button>
            ) : null}
          </Notice>
        ) : null}
      </div>

      {loadFailure && !loading && policies.length === 0 ? null : policies.length === 0 && !loading ? (
        <EmptyState
          title="No policies yet"
          description="Create an agent first, then set its limits here."
        />
      ) : (
        <ul className="space-y-4">
          {policies.map((policy) => (
            <li key={policy.agentId}>
              <PolicyCard
                policy={policy}
                isEditing={editing === policy.agentId}
                busy={busyId === policy.agentId}
                canWrite={canWrite}
                draft={draft}
                errors={errors}
                onStartEdit={() => startEdit(policy)}
                onCancel={() => setEditing(null)}
                onDraftChange={setDraft}
                onPublish={(event) => void publish(event, policy)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
