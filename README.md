# Aegora Frontend

Next.js web console for owners, developers, approvers, reviewers and providers.

**Status:** Next.js 16 App Router with marketing landing (`/`), protected console routes (`/overview`, `/agents`, …), a **demo auth stub**, and a **mock Agents** console page (list/create/pause/revoke — not API-backed). Run `npm install` then `npm run dev` (Turbopack by default).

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
│   ├── ui/          # Button, PageHeader, …
│   ├── brand/
│   └── aeri/
└── lib/
    ├── api/         # OpenAPI client boundary (stub today)
    └── auth/        # demo session stub → real auth later
```

Feature-specific code belongs in `features/<feature>`. Truly reusable UI primitives belong in `components/ui`. `src/app` stays thin (routes/layouts only). Backend OpenAPI is the API source of truth — do not reimplement financial policy in the browser.

## Styling

- **Tailwind CSS v4** only — see [`docs/STYLING.md`](docs/STYLING.md).
- Tokens in `src/app/globals.css` (`@theme`); utilities for console/forms; shared `scene-*` + feature `@layer components` for animated scenery (not CSS modules).
