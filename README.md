<p align="center">
  <img src="public/aeri/aegora-brand-mark.png" alt="Aegora" width="128" />
</p>

# Aegora Frontend

Next.js web console for owners, developers, approvers, reviewers and providers.

**Live console:** [https://aegora.cindypua.com/](https://aegora.cindypua.com/)

**Status:** Next.js 16 App Router. The marketing landing is `/`. Console routes (`/overview`, `/agents`, `/policies`, `/approvals`, `/preflight`, `/services`, `/transactions`, `/trust`, `/developers`, `/settings`) call the Nest API through the same-origin proxy at `/api/aegora` when `NEXT_PUBLIC_API_BASE_URL` is set. Human sign-in is a signed demo session locally, or portable OIDC when the `OIDC_*` variables are set ([ADR-0012](https://github.com/bcd-Aegora/aegora-docs/blob/main/adr/0012-authentication-model.md)). The browser never sees the API credential.

### Live API (local)

```bash
cp .env.example .env.local
# NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
# Leave SESSION_SECRET blank locally. Production needs a private value of at least 32 characters.
npm install
npm run dev:stack   # backend (Docker Postgres/Redis, migrations, API) + console, together
```

`npm run dev:stack` expects `aegora-backend` checked out next to this repo (or set `AEGORA_BACKEND_DIR`). It starts Postgres and Redis, applies migrations, then starts the API, or reuses one already answering on `AEGORA_API_BASE_URL` (default `http://localhost:4000`). Once `/health/ready` passes, it starts `next dev`. If any step fails, everything stops and the reason is printed. Ctrl+C stops both servers. Use plain `npm run dev` when the API is already running elsewhere.

If the console says "The API is not configured", `.env.local` is missing `NEXT_PUBLIC_API_BASE_URL` or `AEGORA_API_BASE_URL`, so the console has no API to call.

Leave `OIDC_*` unset for demo mode. The proxy then sends `Bearer dev:<session user id>`. It does not send a shared `AEGORA_API_TOKEN`. With the backend running (`JWT_ISSUER` empty and `POST /v1/dev/bootstrap` done):
- `/agents` — create/pause/resume/revoke
- `/policies` — publish versioned limits (display amounts → base units)
- `/preflight` — guided live path: agent → policy → `POST /v1/preflight` → approve/reject → settle
- `/approvals` — approve/reject PENDING REVIEW rows
- `/services` — live catalog + settlement success/fail counts
- `/transactions` — live settlement ledger joined with receipts
- `/trust` — live receipt anchors (`inprocess:` local marks, or `0x…` registry txs when backend `EVIDENCE_ANCHOR_MODE=rpc`)

Backend demo smoke (API up): `npm run demo:smoke` in `aegora-backend`. For local Hardhat on-chain evidence: `aegora-backend/docs/HARDHAT_EVIDENCE.md` then `npm run demo:smoke:chain`.

### Container

The console image is a standalone Next build. It joins `cindy-edge` so a reverse proxy can reach it, and `aegora-private` so only the console can reach the API.

```bash
docker network create aegora-private   # once; cindy-edge is the existing proxy network
docker compose --env-file .env.production up -d --build
```

Copy `.env.production.example` to `.env.production` first. For a published port on this machine, add `docker-compose.local.yml`. The API side of `aegora-private` lives in `aegora-backend`.

The landing page includes AERI in layered and real 3D modes, with hover reactions, scroll choreography and reduced-motion support. See [AERI behavior and verification](docs/AERI.md).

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
│   ├── auth/            # OIDC login, callback, logout
│   ├── api/aegora/      # same-origin proxy to the backend
│   └── (dashboard)/
│       ├── overview/
│       ├── agents/
│       ├── policies/
│       ├── approvals/
│       ├── preflight/
│       ├── services/
│       ├── transactions/
│       ├── trust/
│       ├── developers/
│       ├── provider/
│       └── settings/
├── features/
│   ├── marketing/
│   ├── auth/
│   ├── dashboard/
│   ├── agents/
│   ├── policies/
│   ├── approvals/
│   ├── providers/
│   ├── settings/
│   ├── developers/
│   └── transactions/
├── components/
│   ├── ui/          # Button, PageHeader, Modal, Meter, …
│   ├── brand/       # wordmark (uses public/aeri/aegora-brand-mark.png)
│   └── aeri/
└── lib/
    ├── domain/      # ALLOW/REVIEW/BLOCK + reason-code copy
    ├── api/         # typed client generated from backend OpenAPI
    └── auth/        # signed demo session + OIDC BFF (ADR-0012)
```

Feature-specific code belongs in `features/<feature>`. Truly reusable UI primitives belong in `components/ui`. `src/app` stays thin (routes/layouts only). Backend OpenAPI is the API source of truth — do not reimplement financial policy in the browser.

## Styling

- **Tailwind CSS v4** only — see [`docs/STYLING.md`](docs/STYLING.md).
- Tokens in `src/app/globals.css` (`@theme`); utilities for console/forms; shared `scene-*` + feature `@layer components` for animated scenery (not CSS modules).
