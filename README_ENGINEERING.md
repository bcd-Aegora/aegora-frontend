# Aegora Frontend — Engineering Conventions

Deep conventions companion to `README.md`. Current routes, auth, and the container run are documented there.

**Canonical PRD / ADRs:** https://github.com/bcd-Aegora/aegora-docs

- Next.js App Router; TypeScript; feature-oriented UI code (`src/features/auth`, `dashboard`, `agents`, `policies`, `approvals`, `providers`, `transactions`, `developers`, `settings`).
- `src/app` owns routes/layouts. Keep API/domain logic out of page components.
- Generated or contract-validated client types must match backend OpenAPI; UI must not implement its own authoritative financial policy.
- Show clear loading/empty/error/permission-denied states and explicit testnet/asset/amount/network/recipient before sensitive actions.
- Accessibility, keyboard navigation, and responsive layouts are required acceptance criteria.
- Never expose backend secrets or wallet private keys in `NEXT_PUBLIC_*` variables.
- Cover governance and payment flows with the `npm test` suite (`node:test` under `src/**/*.test.ts`). UI permission checks are not a substitute for the backend.
