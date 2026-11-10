# Aegora design system

Updated November 9, 2026 after the color correction: original light opal marketing and pearl console. The existing AERI character, authored GLB, brand PNG and wordmark remain the identity.

## Foundations

| Token | Value | Use |
| --- | --- | --- |
| brand-indigo | #192b78 | Primary actions, console ink |
| ink-deep | #121f5c | Marketing atmosphere |
| marketing-ground | #f5f8ff | Public page ground |
| brand-pearl | #f5f8ff | Console / light text |
| brand-ice | #e5efff | Secondary surfaces |
| brand-lilac | #cab2f6 | Selection, mascot ribbon |
| brand-cyan | #a4e8f6 | Focus, verified / allowed accents |
| brand-muted | #526492 | Secondary light-surface text |
| marketing-muted | #526492 | Secondary dark-surface text |

Keep decision labels alongside semantic colors: ALLOW (cyan), REVIEW (amber), BLOCK (rose). Labels never depend on color or mascot expression.

Typography: existing Bricolage Grotesque for editorial headings and Hanken Grotesk for reading/UI. Hero 48–96px, section heads 32–64px, console titles 28–36px, body 16–18px, metadata 12–14px. Use tabular numerals for money; monospace only for identifiers/code. Tracking no tighter than -0.04em.

Spacing: 4/8/12/16/24/32/48/64/96/128px. Maximum marketing width 1280px; 24px mobile gutters. Grid: asymmetric two-column hero, broad editorial explanation, interactive workflow, demo workbench, console preview, developer section, closing CTA. Responsive changes at 640, 900 and 1200px; no horizontal page scrolling.

Controls: minimum 44px interaction area, 12px radius, visible focus, persistent labels, actionable validation text. Panels use 12–16px radius, quiet border or restrained tinted shadow. Pills only for short status and compact controls.

## Marketing (Persuade)

First viewport: the exact headline “Autonomy, without losing control.” beside the actual opal mascot, bounded by a policy-ring diagram labelled request / policy / evidence. The character is a guide; policy determines the decision. Primary CTA goes to the editable simulated decision; secondary opens the protected console demo.

Signature interaction: changing a transaction or a rule visibly changes the decision and its reasons. Six selectable workflow stages explain identity, policy, risk, human review, payment and evidence. No scroll hijacking or full-page floating actor.

Use the existing Three.js model only in the bounded hero. The original PNG is the first render and fallback. Reduced motion and motion-off preserve a static composition. No new mascot illustrations or altered silhouette.

## Console (Operate)

Pearl ground, white surfaces, indigo ink. Navigation and task hierarchy lead; financial amount, test asset/network, provider and policy consequence stay visible. Shared components also style the public console preview. Forms are explicit and reversible. The guided /preflight workspace is a simulation separate from production API contracts and existing sample ledgers.

## Motion and access

Use existing ease cubic-bezier(0.16,1,0.3,1), 160–250ms interaction changes. Hero motion stops with user pause, reduced motion, hidden document and offscreen scene. Semantic links/buttons/forms, visible focus, labelled tables and state text. Browser selection uses lilac/indigo; input caret and focus use brand colors.

## Product truth

No invented metrics, certifications, customers or live payment claims. Public decision labels map AUTO_APPROVE → ALLOW, REQUIRE_APPROVAL → REVIEW, REJECT → BLOCK. Demonstration evidence is local illustrative data, never a blockchain receipt. x402 explanations are conceptual integration architecture, not a fabricated SDK. PRD in aegora-docs is the available source; proposal PDF was not located.
