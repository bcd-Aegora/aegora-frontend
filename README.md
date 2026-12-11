<p align="center">
  <img src="public/aeri/aegora-brand-mark.png" alt="Aegora" width="128" />
</p>

# Aegora Frontend

Next.js web console for owners, developers, approvers, reviewers and providers.

**Live console:** [https://aegora.cindypua.com/](https://aegora.cindypua.com/)

**Status:** Next.js 16 App Router. The marketing landing is `/`. Console routes call the Nest API through the same-origin proxy at `/api/aegora` when `NEXT_PUBLIC_API_BASE_URL` is set:

- `/overview`, `/agents` (and `/agents/[id]`), `/policies`, `/approvals`, `/developers`, `/services`, `/transactions`, `/trust`, `/provider`, `/status`, `/settings`

Human sign-in is a signed demo session locally, or portable OIDC when the `OIDC_*` variables are set ([ADR-0012](https://github.com/bcd-Aegora/aegora-docs/blob/main/adr/0012-authentication-model.md)). Unverified accounts are sent to `/verify-email` first. The browser never sees the API credential.

Approvers link a wallet in **Settings**. The wallet is an EIP-1193 browser wallet (for example MetaMask). It signs approval payloads in the browser. The console never holds a private key.

### Live API (local)

```bash
cp .env.example .env.local
# NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
# Leave SESSION_SECRET blank locally. Production needs a private value of at least 32 characters.
npm install
npm run dev:stack   # backend (Docker Postgres/Redis, migrations, API) + console, together
```

`npm run dev:stack` expects `aegora-backend` checked out next to this repo (or set `AEGORA_BACKEND_DIR`). It starts Postgres and Redis, applies migrations, then starts the API, or reuses one already answering on `AEGORA_API_BASE_URL` (default `http://localhost:4000`). Once `/health/ready` passes, it starts `next dev`. If any step fails, everything stops and the reason is printed. Ctrl+C stops both servers. Use plain `npm run dev` when the API is already running elsewhere.

If the console says "The API is not configured", `.env.local` is missing `NEXT_PUBLIC_API_BASE_URL` or `AEGORA_API_BASE_URL`.

Leave `OIDC_*` unset for demo mode. The proxy then sends `Bearer dev:<session user id>`. It does not send a shared `AEGORA_API_TOKEN`. With the backend running (`JWT_ISSUER` empty and `POST /v1/dev/bootstrap` done):

- `/agents`: create, pause, resume and revoke agents. Each agent has a detail page at `/agents/[id]` with an on-chain vault card (`GET /v1/agents/:id/vault`).
- `/policies`: publish versioned limits. Display amounts are converted to base units.
- `/developers`: the preflight console, a guided path: agent → policy → `POST /v1/preflight` → approve or reject → settle. An `ALLOW` decision can be settled from here, and a vault coverage note warns when the agent's vault cannot cover an allowed payment.
- `/approvals`: approve or reject pending `REVIEW` requests. In `rpc-v2`, approving asks the linked wallet to sign the payment. Approved requests show their payment outcome, and approved reviews can be settled.
- `/services`: live service catalog with settlement success and failure counts.
- `/transactions`: live settlement ledger joined with receipts.
- `/trust`: live receipt anchors (`inprocess:` local marks, or `0x…` registry transactions when the backend runs `EVIDENCE_ANCHOR_MODE=rpc-v2`).
- `/status`: system status for owners and admins. It shows dependency health, the chain head, backend wallet balances, chain-sync jobs and 24-hour payment outcomes, from `GET /v1/ops/status`.
- `/settings`: workspace members (including resend invite) and the approval wallet card.
- `/provider`: the provider view.

Backend demo smoke (API up): `npm run demo:smoke` in `aegora-backend`. For local Hardhat on-chain evidence, see `aegora-backend/docs/HARDHAT_EVIDENCE.md`, then run `npm run demo:smoke:chain`.

### Container

The console image is a standalone Next build. It joins `cindy-edge` so a reverse proxy can reach it, and `aegora-private` so only the console can reach the API.

```bash
docker network create aegora-private   # once; cindy-edge is the existing proxy network
docker compose --env-file .env.production up -d --build
```

Copy `.env.production.example` to `.env.production` first. For a published port on this machine, add `docker-compose.local.yml`. The API side of `aegora-private` lives in `aegora-backend`.

The landing page includes AERI in layered and real 3D modes, with hover reactions, scroll choreography and reduced-motion support. See [AERI behavior and verification](docs/AERI.md).

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Next.js dev server |
| `npm run dev:stack` | Backend and console together (see above) |
| `npm run build`, `npm run start` | Production build and server |
| `npm run lint`, `npm run typecheck`, `npm run test` | ESLint, TypeScript, and unit tests (`src/**/*.test.ts`) |
| `npm run openapi:generate` | Regenerate API types from `openapi/openapi.json` |
| `npm run openapi:sync` | Copy the backend OpenAPI document and regenerate the types |

Canonical product PRD, architecture and ADRs: [`aegora-docs`](https://github.com/bcd-Aegora/aegora-docs).

Read:
1. [`aegora-docs`](https://github.com/bcd-Aegora/aegora-docs)
2. `AGENTS.md`
3. `docs/ARCHITECTURE.md`
4. `docs/TESTING.md`
5. `README_ENGINEERING.md`

## Structure

```text
src/
├── app/
│   ├── (auth)/          # /login, /signup
│   ├── (setup)/         # /welcome, /workspaces/new, /verify-email
│   ├── auth/            # OIDC login, callback, logout
│   ├── api/aegora/      # same-origin proxy to the backend
│   ├── page.tsx         # marketing landing
│   └── (dashboard)/
│       ├── overview/
│       ├── agents/      # agents and agents/[id]
│       ├── policies/
│       ├── approvals/
│       ├── developers/  # preflight console and settle now
│       ├── services/
│       ├── transactions/
│       ├── trust/
│       ├── provider/
│       ├── status/
│       └── settings/
├── features/
│   ├── marketing/
│   ├── auth/
│   ├── onboarding/      # email verification step
│   ├── dashboard/
│   ├── agents/
│   ├── policies/
│   ├── approvals/
│   ├── providers/
│   ├── settings/        # members and approval wallet card
│   ├── status/          # system status page
│   ├── developers/
│   └── transactions/
├── components/
│   ├── ui/          # Button, PageHeader, Modal, Meter, …
│   ├── brand/       # wordmark (uses public/aeri/aegora-brand-mark.png)
│   └── aeri/
└── lib/
    ├── api/         # typed client generated from backend OpenAPI
    ├── auth/        # signed demo session, OIDC BFF (ADR-0012), dashboard access
    ├── domain/      # ALLOW/REVIEW/BLOCK + reason-code copy
    └── wallet/      # EIP-1193 browser wallet helpers
```

Feature-specific code belongs in `features/<feature>`. Truly reusable UI primitives belong in `components/ui`. `src/app` stays thin (routes and layouts only). The backend OpenAPI document is the API source of truth. Do not reimplement financial policy in the browser.

## Styling

- **Tailwind CSS v4** only. See [`docs/STYLING.md`](docs/STYLING.md).
- Tokens live in `src/app/globals.css` (`@theme`). Utilities cover the console and forms. Shared `scene-*` and feature `@layer components` classes handle the animated scenery. Do not use CSS modules.
