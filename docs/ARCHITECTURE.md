# Frontend Architecture

**System-level PRD/ADRs:** https://github.com/bcd-Aegora/aegora-docs

## Pattern

Feature-oriented Next.js architecture.

```text
src/
├── app/                 # routes + layouts only (thin)
│   ├── (auth)/
│   └── (dashboard)/
├── features/            # product domains (auth, marketing, dashboard, agents, …)
├── components/
│   ├── ui/              # reusable primitives (Button, PageHeader, …)
│   ├── brand/
│   └── aeri/
└── lib/
    ├── api/             # typed API client boundary (OpenAPI later)
    └── auth/            # demo HMAC + portable OIDC BFF (ADR-0012; AEGORA_FORCE_DEMO dual UI)
```

Rules:
- `app/` composes features; keep business UI out of route files.
- Feature-specific code stays in `features/<domain>`.
- Shared primitives live in `components/ui`; character/brand assets stay in `components/aeri` and `components/brand`.
- Remote calls go through `lib/api` once OpenAPI exists — do not reimplement financial policy in the browser.
- UI role/session state is UX only; the backend remains authoritative.

## Styling

**Tailwind CSS v4 only** (no CSS modules). Decision tree and file map: [`docs/STYLING.md`](./STYLING.md).

| Surface | Approach |
| --- | --- |
| Console / forms / shared UI | Tailwind **utilities** + `components/ui` |
| Shared opal world (dunes, pearls, rings) | `src/styles/scene.css` (`scene-*`) composed by marketing + auth |
| Marketing film / auth shell / AERI | Feature `@layer components` sheets for layout + animation that utilities can’t express cleanly |

Tokens live in `src/app/globals.css` (`:root` + `@theme inline`) so utilities like `bg-brand-ice` and `text-brand-indigo` match the brand.

Do not introduce a second CSS framework (Bootstrap, MUI theme system, etc.) without an ADR in `aegora-docs`.

## Data state

Use:
- server/cache state for remote data;
- local component state for local UI;
- URL state for shareable filters;
- global client state only when genuinely cross-cutting.

Do not place all server state in one global store merely for convenience.
