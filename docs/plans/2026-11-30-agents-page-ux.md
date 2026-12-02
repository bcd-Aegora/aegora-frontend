# Agents page UX Implementation Plan

> **For agentic workers:** Execute task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Attention-first Agents page with create-in-modal (when fleet exists) and clearer post-create handoff to spending rules.

**Architecture:** Add pure `attentionFor` helper + `AgentAttention` UI; move overview into `PageHeader.next`; wrap create in shared `Modal` when not empty; keep cards/list and listing URL state.

**Tech Stack:** Next.js client components, existing UI kit (`Modal`, `PageHeader`, `Button`, `Notice`), current agents feature modules.

**Spec:** `docs/specs/2026-11-30-agents-page-ux-design.md`

## Global Constraints

- Do not change agent create/lifecycle API contracts or RBAC
- Preserve URL-backed search/filter/sort/page and dual view memory
- No side borders on cards; status via badges + words
- “New agent” remains the only solid primary on the page; Set rules stays outlined
- Speculative money copy: settled today only, never remaining budget

## File map

| File | Responsibility |
| --- | --- |
| `src/features/agents/agentAttention.ts` | Rank + reason for attention items |
| `src/features/agents/agentAttention.test.ts` | Unit tests |
| `src/features/agents/AttentionSpotlight.tsx` | Spotlight UI |
| `src/features/agents/agentSummary.ts` | Header “Your move” copy (+ waiting when known) |
| `src/features/agents/NewAgentModal.tsx` | Modal shell around create form |
| `src/features/agents/AgentsPage.tsx` | Wire attention, header next, modal create, success notice |
| `src/features/agents/AgentToolbar.tsx` | Drop summary slot |
| `DESIGN.md` | Agents section update |

---

### Task 1: `attentionFor` helper + tests

- [x] Add `agentAttention.ts` with `AttentionReason` and `attentionFor(...)`
- [x] Cover frozen / needs-rules / waiting / near-limit / paused / revoked-excluded / ranking / cap order
- [x] Run tests

### Task 2: `AttentionSpotlight` + summary tweaks

- [x] Build `AttentionSpotlight` (max 4 rows, CTAs, `#agent-attention`)
- [x] Extend `summaryFor` for optional waiting total; keep null when quiet
- [x] Update `agentSummary.test.ts`

### Task 3: Create modal + page wiring

- [x] `NewAgentModal` using `Modal` + existing `NewAgentPanel` content (or extract shared form)
- [x] `AgentsPage`: header `next`, attention block, modal vs inline create, post-create success with Set rules
- [x] Slim `AgentToolbar` (no summary prop)
- [x] Update `DESIGN.md`

### Task 4: Verify

- [x] Run agent feature tests + typecheck/lint on touched files
