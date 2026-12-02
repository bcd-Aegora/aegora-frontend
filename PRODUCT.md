# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primary: the approver / owner who must decide quickly on a held agent payment. They need amount, asset/network, provider and the policy consequence in one glance, and the confidence that the decision is recorded.
Secondary (confirmed by the repo, not yet prioritised): developers wiring agents and policies, reviewers/auditors tracing transactions and on-chain evidence, and providers receiving payments.

## Product Purpose
Aegora is a governed-payments console for AI agents. An agent proposes a payment; Aegora evaluates it against a pinned, versioned policy and resolves it as ALLOW, REVIEW (human approval) or BLOCK (fail closed) before settlement. Success is an approver who decides in seconds and an auditor who can later verify why.

## Positioning
Control before settlement: policy-pinned decisions, human approval lines, and verifiable evidence (audit timeline, on-chain trust) for agent spending. The backend is authoritative for financial rules; the browser never re-implements them.

## Operating Context
Next.js 16 App Router. Marketing landing with the AERI mascot (layered and 3D modes, scroll film), auth shell (cinematic demo login/signup locally; portable OIDC / Auth0 for real identity — ADR-0012 dual workflow via `AEGORA_FORCE_DEMO`), and a protected console: Overview, Agents, Policies, Approvals, Services, Transactions, Trust, Provider, Settings. Live data goes through the typed BFF client when `NEXT_PUBLIC_API_BASE_URL` is set.

## Capabilities and Constraints
- Every data-driven view considers loading, empty, success, validation failure, permission denied and dependency failure.
- Financial actions must clearly show amount, asset/network, provider and approval/policy consequence.
- UI permission checks are UX only. Never expose keys or secrets to the browser.
- Tailwind CSS v4 with tokens in `src/app/globals.css`; feature code in `src/features/<feature>`, primitives in `src/components/ui`.
- Demo copy must stay honest: sample policies, test networks, no funds sent.

## Brand Commitments
Name Aegora; mascot AERI; the incumbent blue/lavender "sky" palette and AERI identity are kept and evolved (user-confirmed), not replaced.

## Evidence on Hand
No real customers, testimonials or benchmarks. Do not fabricate any. Canonical PRD and ADRs live in the aegora-docs repo.

## Product Principles
1. Decision clarity beats decoration: the consequence of an action is always visible before it is taken.
2. Fail closed, and say so plainly.
3. The console is calm and precise; the landing and auth carry the boldness.
4. Every decision leaves a verifiable trail the user can follow in one click.

## Accessibility & Inclusion
Respect reduced motion (already supported for AERI); keyboard-operable approve/reject flows; do not rely on colour alone for ALLOW/REVIEW/BLOCK.
