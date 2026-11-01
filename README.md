# Aegora Frontend

Next.js web console for owners, developers, approvers, reviewers and providers.

**Status:** scaffold / folder placeholders — no runnable Next.js app yet (`package.json` lands in a follow-up).

Canonical product PRD, architecture and ADRs: [`aegora-docs`](https://github.com/bcd-Aegora/aegora-docs).

Read:
1. [`aegora-docs`](https://github.com/bcd-Aegora/aegora-docs)
2. `AGENTS.md`
3. `docs/ARCHITECTURE.md`
4. `docs/TESTING.md`
5. `README_ENGINEERING.md`

## Suggested structure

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
│   ├── agents/
│   ├── policies/
│   ├── approvals/
│   ├── providers/
│   └── transactions/
├── components/
│   ├── ui/
│   └── shared/
└── lib/
    ├── api/
    ├── auth/
    └── validation/
```

Feature-specific code belongs in `features/<feature>`. Truly reusable UI primitives belong in `components/ui`. `src/app` stays thin (routes/layouts only). Backend OpenAPI is the API source of truth — do not reimplement financial policy in the browser.
