# Developers page

Date: 2026-11-13
Scope: fourth slice of follow-up project 2 in `2026-11-13-product-audit-and-ia-design.md` (§4.9 Developers). Branch `feat/developers-page` from `main`.

## 1. Goal

A developer integrating an agent can reach a governed payment decision in minutes: pick an agent, send a real preflight, see the raw request and response, and look up what every reason code means and how to fix it.

## 2. What exists

- `POST /v1/preflight` is wrapped by `ApiClient.preflight({ agentId, idempotencyKey, amountBaseUnits, asset, network, providerId, category? })`. The response carries `requestId, decisionId, decision, reasonCodes, policyId, policyVersion, policyHash, approvalId, evaluatedAt, correlationId`.
- `REASON_COPY` and `DECISION_META` already describe every code. `describePreflightError` already gives plain-language failures.
- `permissions.ts` already has `PREFLIGHT_RUN` (`preflight:run`) for owner, admin and developer. Developers is not in the nav yet (spec §3 lists it, mapped to `preflight:run`).
- The existing `/preflight` page is a guided wizard (create agent, publish policy, preflight, approve, settle). It is merged into Spending rules by the console redesign and is **not touched** here.
- The API client authenticates with the session and an `x-workspace-id` header through the same-origin proxy. There are no API keys yet (spec §8).

## 3. Access and nav

- Route `/developers`; nav item "Developers" gated on `preflight:run` through `visibleNav`. The permission-denied state (existing component) shows for a role without it who opens the URL.
- `/developers` joins the protected dashboard paths: `DASHBOARD_NAV`/`DASHBOARD_HREFS` and the proxy matcher stay aligned (existing `nav.test.ts` checks this). A new nav icon is added to `icons.tsx` and `NavIconName`.
- The command palette picks the item up through `visibleNav`.

## 4. Page sections, in order

### 4.1 Quickstart
Three short steps. (1) Choose an agent from `listAgents`, or go to Agents to create one; its id is shown. (2) A copyable `POST /v1/preflight` snippet (curl and fetch) with the chosen agent id and a fresh idempotency key filled in. The snippet uses a placeholder idempotency key and an `authorization: Bearer $AEGORA_API_TOKEN` placeholder (never a real token). The text says honestly that API keys are not issued yet, that the snippet only works from a server holding the workspace service credential, and that the in-page console works through the signed-in session. (3) What to do with each decision: ALLOW proceed, REVIEW wait for a person (see Approvals), BLOCK stop and read the reason codes.

### 4.2 Preflight console (user decision: sends a real request)
- Form: agent (select), amount in base units, asset, network, provider (select from `listProviders`), optional category. The idempotency key is generated (`pf_<uuid>`) and shown; a "New key" control regenerates it.
- Before the first send a banner states: "This creates a real payment request in this workspace. A REVIEW result appears in Approvals." Nothing is sent without pressing Send.
- Send calls `ApiClient.preflight`. The raw request body and the raw response JSON are shown side by side, with the decision, reason codes in words, and links to Approvals (when `approvalId` is set and the role has `approvals:read`; otherwise text says a reviewer must decide, with the approval id) and Payments. The key regenerates after a successful response or a definite API rejection (400/401/403/404/409/410/422); after a timeout, network error or 5xx it is kept so a retry cannot create a duplicate request.
- Validation (`buildPreflightRequest`): agent and provider required; amount is a positive integer string of base units; asset and network non-empty. Invalid input shows field errors and sends nothing.
- A double-submit guard stops a second send while one is in flight. A failure shows `describePreflightError` text with the correlation id and keeps the request JSON visible; "No response was received" appears only for transport failures (timeout, network). When the API answered with an error, the pane shows status, code, message and correlation id.
- Demo mode (API not configured): the form is disabled with an explanation. No simulated JSON is shown.

### 4.3 Decision and reason codes
Searchable table: code, meaning (`REASON_COPY`), what to do (new `REASON_FIX: Record<ReasonCode, string>`). The record type makes a new backend code fail typecheck until it has copy. The three decisions (`DECISION_META`) are listed above the table. Search matches code and text; an empty result says so.

### 4.4 API keys and Webhooks
Two locked cards that say plainly the backend does not offer them yet. No fake keys, no disabled-looking inputs that suggest they work.

## 5. Units

| Unit | Responsibility |
|---|---|
| `developers/buildPreflightRequest.ts` | Pure: form values to request body, validation errors |
| `developers/snippets.ts` | Pure: curl and fetch snippet builders |
| `developers/reasonCodeTable.ts` | Pure: `REASON_FIX`, row building, `filterReasonCodes` |
| `developers/QuickstartSection.tsx`, `PreflightConsole.tsx`, `ReasonCodesSection.tsx`, `LockedSection.tsx` | UI |
| `developers/DevelopersPage.tsx` | Composes the sections; loads agents and providers once |
| `app/(dashboard)/developers/page.tsx` | Server route: session, role, workspace id |

## 6. States

Each section handles loading, empty, success, validation failure, permission denied and dependency failure. No agents: the quickstart and console point to Agents. No providers: the console says so and disables Send. A failed agent or provider load shows a retryable warning and does not claim "no agents".

## 7. Testing

- Unit (node:test): `buildPreflightRequest` (valid, each missing field, non-integer, zero, negative, leading zeros), snippet builders (agent id and key present, body is valid JSON), `filterReasonCodes` (code match, text match, no match, empty query), and a check that every `ReasonCode` has a fix string.
- `nav.test.ts` stays green with the new route.
- Browser, demo mode: nav item for developer/owner, hidden for reviewer, reviewer denied at the URL, console disabled, codes searchable. Live (if the backend can run): a real send shows request and response JSON, a REVIEW result links to Approvals, a failed send shows the error.

## 8. Out of scope

API keys and webhooks (backend); a simulated demo console; saving requests; SDK generation; changing the existing `/preflight` page.
