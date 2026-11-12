// src/features/agents/useAgentLifecycle.ts
"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import type { ApiClient } from "@/lib/api/client";
import { describeApiError } from "@/lib/api/describeApiError";
import { lifecycleMessage } from "./lifecycleMessages";
import { INITIAL_LIFECYCLE_STATE, lifecycleReducer } from "./lifecycleState";
import { mapApiAgent } from "./mapApiAgent";
import type { Agent, AgentStatus } from "./types";

/** Success messages are confirmation, not state: let them fade. */
const SUCCESS_DISMISS_MS = 6000;

/**
 * Pause, resume and revoke for one page. The page owns its agent data and is told about each
 * change through `onUpdated`. No permission checks here: the UI gates buttons, the backend decides.
 */
export function useAgentLifecycle({
  api,
  live,
  onUpdated,
}: {
  api: ApiClient;
  live: boolean;
  onUpdated: (next: Agent) => void;
}) {
  const [state, dispatch] = useReducer(lifecycleReducer, INITIAL_LIFECYCLE_STATE);
  // The reducer ignores a second "start", but an await in flight needs its own guard.
  const inFlight = useRef(false);

  useEffect(() => {
    if (state.feedback?.tone !== "success") return;
    const timer = setTimeout(() => dispatch({ type: "clear-feedback" }), SUCCESS_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [state.feedback]);

  const setStatus = useCallback(
    async (agent: Agent, status: AgentStatus) => {
      if (inFlight.current) return;

      if (!live) {
        onUpdated({ ...agent, status, updatedAt: new Date().toISOString() });
        dispatch({ type: "succeeded", text: lifecycleMessage(agent.name, status, false) });
        return;
      }

      inFlight.current = true;
      dispatch({ type: "start", id: agent.id });
      try {
        const updated =
          status === "PAUSED"
            ? await api.pauseAgent(agent.id)
            : status === "REVOKED"
              ? await api.revokeAgent(agent.id)
              : await api.resumeAgent(agent.id);
        onUpdated(mapApiAgent(updated));
        dispatch({ type: "succeeded", text: lifecycleMessage(agent.name, status, true) });
      } catch (error) {
        const failure = describeApiError(error, { mode: "saving", subject: "agents" });
        dispatch({ type: "failed", tone: failure.tone, text: failure.text });
      } finally {
        inFlight.current = false;
      }
    },
    [api, live, onUpdated],
  );

  return {
    busyId: state.busyId,
    confirmingId: state.confirmingId,
    feedback: state.feedback,
    setStatus,
    askRevoke: useCallback((id: string) => dispatch({ type: "ask-revoke", id }), []),
    cancelRevoke: useCallback(() => dispatch({ type: "cancel-revoke" }), []),
    clearFeedback: useCallback(() => dispatch({ type: "clear-feedback" }), []),
  };
}
