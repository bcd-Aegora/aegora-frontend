# AGENTS.md — Aegora Frontend

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

Use a feature-oriented Next.js architecture.

Rules:
- route components compose features and avoid large business logic;
- API calls go through the typed client;
- do not recreate backend financial rules in the browser;
- UI permission checks are UX only; backend is authoritative;
- feature-specific code stays with the feature;
- generic UI primitives stay reusable.

Every data-driven feature should consider:
- loading;
- empty;
- success;
- validation failure;
- permission denied;
- dependency failure.

Financial actions must clearly show amount, asset/network, provider and approval/policy consequence.

Never expose wallet private keys or backend secrets to the browser.

## Explain after coding

Whenever you finish writing or changing code (or project structure/docs that affect how the system works), end with a short teaching-style recap the user can reuse in interviews or reviews:

1. **What changed** — the behavior or capability change in plain language (not a raw file dump).
2. **Why** — the problem or goal this solves.
3. **How it works** — the important control flow, data flow, or design decision (not a line-by-line dump).
4. **How we know** — for auth, policy, payment, migration, or other high-risk changes: the check, test, or evidence that supports the change. Omit when not relevant.
5. **Key terms** — briefly define anything non-obvious introduced in that change (e.g. ABI, `.gitkeep`, registry). Omit when nothing new was introduced.

Keep it clear and exam-friendly. Prefer concrete examples from the change over generic theory. Do this even for small cleanups when they affect understanding of the project. Skip empty optional sections rather than padding them.
