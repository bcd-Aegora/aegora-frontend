export type LifecycleFeedback = { tone: "success" | "danger" | "warning"; text: string } | null;

export type LifecycleState = {
  /** The agent whose status change is in flight. At most one at a time. */
  busyId: string | null;
  /** The agent whose revoke confirmation is open. */
  confirmingId: string | null;
  feedback: LifecycleFeedback;
};

export type LifecycleAction =
  | { type: "ask-revoke"; id: string }
  | { type: "cancel-revoke" }
  | { type: "start"; id: string }
  | { type: "succeeded"; text: string }
  | { type: "failed"; tone: "danger" | "warning"; text: string }
  | { type: "clear-feedback" };

export const INITIAL_LIFECYCLE_STATE: LifecycleState = { busyId: null, confirmingId: null, feedback: null };

export function lifecycleReducer(state: LifecycleState, action: LifecycleAction): LifecycleState {
  switch (action.type) {
    case "ask-revoke":
      return state.busyId !== null ? state : { ...state, confirmingId: action.id };
    case "cancel-revoke":
      return { ...state, confirmingId: null };
    case "start":
      return state.busyId !== null ? state : { ...state, busyId: action.id, feedback: null };
    case "succeeded":
      return { busyId: null, confirmingId: null, feedback: { tone: "success", text: action.text } };
    case "failed":
      return { ...state, busyId: null, feedback: { tone: action.tone, text: action.text } };
    case "clear-feedback":
      return { ...state, feedback: null };
  }
}
