# Aegora Frontend

Next.js web console for owners, developers, approvers, reviewers and providers.

**Status:** Next.js 16 App Router with marketing landing (`/`), protected console routes (`/overview`, `/agents`, …), a **demo auth stub**, and console pages for every PRD area. **Agents**, **Policies**, and **Approvals** talk to the Nest API when `NEXT_PUBLIC_API_BASE_URL` is set; other pages still use local demo data. Run `npm install` then `npm run dev` (Turbopack by default).

### Live API (local)

```bash
cp .env.example .env.local
# NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
# AEGORA_API_TOKEN=dev   (server-only; the browser calls /api/aegora, which adds it)
npm run dev
```

With the backend running (`JWT_ISSUER` empty + `POST /v1/dev/bootstrap` done):
- `/agents` — create/pause/resume/revoke
- `/policies` — publish versioned limits (display amounts → base units)
- `/preflight` — guided live path: agent → policy → `POST /v1/preflight` → approve/reject → settle
- `/approvals` — approve/reject PENDING REVIEW rows
- `/services` — live catalog + settlement success/fail counts
- `/transactions` — live settlement ledger joined with receipts
- `/trust` — live receipt anchors (`inprocess:` local marks, or `0x…` registry txs when backend `EVIDENCE_ANCHOR_MODE=rpc`)

Backend demo smoke (API up): `npm run demo:smoke` in `aegora-backend`. For local Hardhat on-chain evidence: `aegora-backend/docs/HARDHAT_EVIDENCE.md` then `npm run demo:smoke:chain`.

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
│   ├── (auth)/
│   └── (dashboard)/
│       ├── overview/
│       ├── agents/
│       ├── policies/
│       ├── approvals/
│       ├── services/
│       ├── transactions/
│       ├── trust/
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
│   └── transactions/
├── components/
│   ├── ui/          # Button, Card, Stat, Meter, Timeline, DecisionBadge, …
│   ├── brand/
│   └── aeri/
└── lib/
    ├── domain/      # ALLOW/REVIEW/BLOCK + reason-code copy
    ├── api/         # OpenAPI client boundary (stub today)
    └── auth/        # demo session stub → real auth later
```

Feature-specific code belongs in `features/<feature>`. Truly reusable UI primitives belong in `components/ui`. `src/app` stays thin (routes/layouts only). Backend OpenAPI is the API source of truth — do not reimplement financial policy in the browser.

## Styling

- **Tailwind CSS v4** only — see [`docs/STYLING.md`](docs/STYLING.md).
- Tokens in `src/app/globals.css` (`@theme`); utilities for console/forms; shared `scene-*` + feature `@layer components` for animated scenery (not CSS modules).
