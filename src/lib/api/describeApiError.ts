import { ApiClientError } from "./client";

export type ApiFailure = {
  tone: "danger" | "warning";
  text: string;
  /** True when trying the same thing again could succeed (server or network trouble). */
  retryable: boolean;
};

/**
 * Turns an API failure into copy a person can act on. UX only: the backend stays the authority
 * on permissions and validity. `saving` failures always say nothing was changed, and `loading`
 * failures say the list is unknown so a failed load is never mistaken for an empty one.
 */
export function describeApiError(
  error: unknown,
  options: { mode: "loading" | "saving"; subject: string },
): ApiFailure {
  const { mode, subject } = options;
  if (error instanceof ApiClientError) {
    const ref = error.correlationId ? ` Reference ${error.correlationId}.` : "";
    if (error.status === 401) {
      return { tone: "warning", retryable: false, text: `Your session has expired. Sign in again to continue.${ref}` };
    }
    if (error.status === 403) {
      if (error.code === "WORKSPACE_ACCESS_DENIED") {
        return {
          tone: "danger",
          retryable: false,
          text:
            mode === "saving"
              ? `You're signed in, but this account is not a member of this workspace, so nothing was changed. Ask a workspace owner to add you.${ref}`
              : `You're signed in, but this account is not a member of this workspace. Ask a workspace owner to add you before the console can load ${subject}.${ref}`,
        };
      }
      return {
        tone: "danger",
        retryable: false,
        text:
          mode === "saving"
            ? `Your role is not allowed to change ${subject} in this workspace. Ask a workspace owner. Nothing was changed.${ref}`
            : `Your role is not allowed to view ${subject} in this workspace. Ask a workspace owner for access.${ref}`,
      };
    }
    if (error.status === 400 || error.status === 422) {
      return { tone: "danger", retryable: false, text: `The API rejected these values: ${error.message} (${error.code}).${ref}` };
    }
    if (error.status === 404 || error.status === 409) {
      return {
        tone: "warning",
        retryable: false,
        text: `${error.message} (${error.code}). The ${subject} changed or no longer exist${mode === "saving" ? ", so nothing was applied" : ""}. Reload to see the current state.${ref}`,
      };
    }
    return {
      tone: "danger",
      retryable: true,
      text:
        mode === "saving"
          ? `The Aegora API failed: ${error.message} (${error.code}). Nothing was changed. Try again.${ref}`
          : `The Aegora API failed: ${error.message} (${error.code}). The list of ${subject} is unknown, not empty.${ref}`,
    };
  }
  if (error instanceof Error && error.name === "TimeoutError") {
    return {
      tone: "danger",
      retryable: true,
      text:
        mode === "saving"
          ? "The Aegora API did not respond in time. Check whether your change was saved before you try again."
          : `The Aegora API did not respond in time, so the list of ${subject} is unknown, not empty.`,
    };
  }
  return {
    tone: "danger",
    retryable: true,
    text:
      mode === "saving"
        ? `Could not reach the Aegora API. Nothing was changed. Check your connection and try again.`
        : `Could not reach the Aegora API, so the list of ${subject} is unknown, not empty. Check that the backend is running.`,
  };
}
