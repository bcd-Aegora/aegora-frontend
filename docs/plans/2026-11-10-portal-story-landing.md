# Portal Story Landing (`/portal`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship an experimental `/portal` route in `aegora-frontend` that recreates Portale’s pinned GSAP portal motion, branded for Aegora with a generated glass-frame still, still-Aeri in the portal, and live `AeriMascot` plus Allow/Review/Block on screen 2 — without changing `/`.

**Architecture:** Self-contained feature island at `src/features/portal-story/` (GSAP + CSS Modules + Portale `--u` tokens mapped to Aegora colors). Thin Next.js App Router entry at `src/app/portal/`. `Page` owns loading/intro/scroll; mutable `PortalState` drives `Portal` each rAF via `matrix3d` quads.

**Tech Stack:** Next.js 16, React 19, TypeScript (`strict`), GSAP 3 + ScrollTrigger, CSS Modules, existing `AeriMascot` / brand mark, node:test via `tsx --test`.

## Global Constraints

- Spec: `docs/specs/2026-11-10-portal-story-landing-design.md` — follow copy, CTAs, moods, and non-goals exactly.
- Do not modify `src/features/marketing/*` or replace `/`.
- Decision vocabulary only: ALLOW / REVIEW / BLOCK (ADR-0009). Decision strip is illustrative only (no API/settlement).
- Headline locked: `Autonomy, without losing control.`
- Primary CTA → `/preflight`; secondary / Sign in → `/login`.
- `AeriMood`: Allow→`happy`, Review→`calm`, Block→`shut`, default `idle` (use `AERI_LABELS`).
- Fonts: Bricolage Grotesque + Hanken Grotesk via existing `--font-display` / `--font-body`.
- GSAP only extra dependency; cleanup must survive React StrictMode (`gsap.context().revert()`, stale-load guards, rAF cancel).
- Wrap pinned `<main>` in a plain `<div>`; `preventDefault` on `a[href="#"]` while mounted.
- Write `backdrop-filter` unprefixed only.
- No invented metrics, customers, certifications, or live payment claims.
- Commits: only when the user asks, or when executing this plan under an explicit “implement and commit” instruction — otherwise leave a clean working tree of completed tasks without committing.

---

## File structure

| Path | Responsibility |
| --- | --- |
| `src/app/portal/page.tsx` | Metadata + render `<PortalStoryPage />` |
| `src/app/portal/layout.tsx` | Minimal full-bleed shell (no dashboard chrome) |
| `src/features/portal-story/Page.tsx` | Load, intro TL, ScrollTrigger, nav theme, hash guard |
| `src/features/portal-story/Page.module.css` | Main stack / pin host |
| `src/features/portal-story/Portal.tsx` | Media + Over layers, rAF quad mapping, still Aeri |
| `src/features/portal-story/Portal.module.css` | Photo box, light plane, portal rim/fill |
| `src/features/portal-story/Preloader.tsx` | Wordmark wash + counter |
| `src/features/portal-story/HeroCopy.tsx` | Badge, h1, CTAs, lead |
| `src/features/portal-story/Ready.tsx` | Screen 2 + live Aeri + decision strip |
| `src/features/portal-story/Nav.tsx` | Fixed header, `data-theme` |
| `src/features/portal-story/Words.tsx` | Split line → word spans |
| `src/features/portal-story/Cursor.tsx` | Fine-pointer glass disc |
| `src/features/portal-story/lib/quad.ts` | Point/Quad helpers + `quadToMatrix3d` |
| `src/features/portal-story/lib/quad.test.ts` | Geometry unit tests |
| `src/features/portal-story/lib/loadImages.ts` | fetch + byte progress + decode |
| `src/features/portal-story/lib/types.ts` | `PortalState` and shared types |
| `src/features/portal-story/styles/tokens.css` | `--u`, colors, type tokens |
| `src/features/portal-story/styles/global.css` | Route-scoped reset when feature mounts |
| `public/portal/hero.webp` | Generated cinematic still |
| `public/portal/aeri-still.webp` | Transparent still Aeri for frame |
| `docs/specs/2026-11-10-portal-story-landing-design.md` | Source of truth (already written) |

---

### Task 1: Geometry helpers (`quad.ts`) with tests

**Files:**
- Create: `src/features/portal-story/lib/quad.ts`
- Create: `src/features/portal-story/lib/quad.test.ts`

**Interfaces:**
- Produces:
  - `export type Point = { x: number; y: number }`
  - `export type Quad = [Point, Point, Point, Point]`
  - `export function segment(t: number, from: number, to: number): number`
  - `export function lerpQuad(a: Quad, b: Quad, t: number): Quad`
  - `export function scaleQuad(q: Quad, c: Point, s: number): Quad`
  - `export function rectQuad(cx: number, cy: number, w: number, h: number): Quad`
  - `export function quadToMatrix3d(w: number, h: number, quad: Quad): string`
  - `export function inOut(t: number): number` — quadratic ease-in-out

- [ ] **Step 1: Write failing tests**

```ts
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { segment, rectQuad, lerpQuad, scaleQuad, inOut, quadToMatrix3d } from "./quad";

describe("portal-story quad", () => {
  it("clamps segment progress to 0..1", () => {
    assert.equal(segment(0.1, 0.2, 0.4), 0);
    assert.equal(segment(0.3, 0.2, 0.4), 0.5);
    assert.equal(segment(0.9, 0.2, 0.4), 1);
  });

  it("builds a centered upright rectangle", () => {
    const q = rectQuad(100, 100, 40, 80);
    assert.deepEqual(q[0], { x: 80, y: 60 });
    assert.deepEqual(q[2], { x: 120, y: 140 });
  });

  it("lerps and scales quads", () => {
    const a = rectQuad(0, 0, 2, 2);
    const b = rectQuad(10, 10, 2, 2);
    const mid = lerpQuad(a, b, 0.5);
    assert.equal(mid[0].x, 4);
    const scaled = scaleQuad(a, { x: 0, y: 0 }, 2);
    assert.deepEqual(scaled[1], { x: 2, y: -2 });
  });

  it("inOut is 0 at 0, 1 at 1, 0.5 at 0.5", () => {
    assert.equal(inOut(0), 0);
    assert.equal(inOut(1), 1);
    assert.equal(inOut(0.5), 0.5);
  });

  it("quadToMatrix3d returns matrix3d(...) with 16 numbers", () => {
    const m = quadToMatrix3d(100, 200, rectQuad(50, 100, 100, 200));
    assert.match(m, /^matrix3d\(/);
    assert.equal(m.slice(9, -1).split(",").length, 16);
  });
});
```

- [ ] **Step 2: Run tests — expect FAIL**

Run: `npm test -- src/features/portal-story/lib/quad.test.ts`  
Expected: FAIL (module not found / cannot resolve)

- [ ] **Step 3: Implement `quad.ts`**

Use the Portale formulas from the design prompt (including `quadToMatrix3d` column-major list and `inOut` as `t < 0.5 ? 2*t*t : 1 - ((-2*t+2)**2)/2`).

- [ ] **Step 4: Run tests — expect PASS**

Run: `npm test -- src/features/portal-story/lib/quad.test.ts`  
Expected: all tests pass

---

### Task 2: Types, image loader, tokens, route shell

**Files:**
- Create: `src/features/portal-story/lib/types.ts`
- Create: `src/features/portal-story/lib/loadImages.ts`
- Create: `src/features/portal-story/styles/tokens.css`
- Create: `src/features/portal-story/styles/global.css`
- Create: `src/app/portal/layout.tsx`
- Create: `src/app/portal/page.tsx`
- Create: `src/features/portal-story/Page.tsx` (stub)
- Create: `src/features/portal-story/Page.module.css`
- Modify: `package.json` (add `gsap`)

**Interfaces:**
- Produces:
  - `export type PortalState = { scale: number; face: number; flash: number; p: number }`
  - `export function createPortalState(): PortalState` → all `0`
  - `export async function loadImages(urls: string[], onProgress: (n: number) => void): Promise<string[]>` — object URLs after decode; on failure log and still resolve what loaded; progress 0..1 using Content-Length when present else finished-file count
- Consumes: none beyond Next/React

- [ ] **Step 1: Install GSAP**

```bash
npm install gsap
```

Expected: `gsap` in `dependencies`.

- [ ] **Step 2: Add `types.ts` and `loadImages.ts`**

`loadImages` must:
1. `fetch` each URL
2. Read body with `ReadableStream` reader; accumulate bytes vs `Content-Length` when available
3. `URL.createObjectURL(blob)` + `new Image()` + `await img.decode()`
4. Call `onProgress` with clamped 0..1
5. Support abort/ignore via caller (caller sets a `cancelled` flag and ignores results)

- [ ] **Step 3: Write `tokens.css`**

Map design tokens:
- `--u` desktop/mobile formulas from spec
- Colors: pearl, indigo, deep, lilac, cyan, muted, glass fills
- Type sizes with `--fit` / `--fit-display` starting at `0.915` / `0.93`
- `--cap: 0.71`
- Font families: `var(--font-display)`, `var(--font-body)`

Scope under `.portalStory` root class so tokens do not leak app-wide unexpectedly (also import into Page).

- [ ] **Step 4: Write route-scoped `global.css`**

Reset for `.portalStory` only: box-sizing, margin 0 on root elements inside, `text-rendering`, link color inherit. Do not blank the whole app.

- [ ] **Step 5: Stub `Page.tsx` + App Router entry**

```tsx
// src/features/portal-story/Page.tsx
"use client";
import "./styles/tokens.css";
import "./styles/global.css";
import styles from "./Page.module.css";

export function PortalStoryPage() {
  return (
    <div className={`portalStory ${styles.root}`}>
      <p>Portal story stub</p>
    </div>
  );
}
```

```tsx
// src/app/portal/page.tsx
import type { Metadata } from "next";
import { PortalStoryPage } from "@/features/portal-story/Page";

export const metadata: Metadata = {
  title: "Portal — Aegora",
  description:
    "Aegora is financial governance for AI agents. Set policy, run preflight, require humans when needed, and keep evidence — before anything settles.",
};

export default function PortalRoutePage() {
  return <PortalStoryPage />;
}
```

```tsx
// src/app/portal/layout.tsx
export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return children;
}
```

- [ ] **Step 6: Verify route**

Run: `npm run dev` → open `http://localhost:3000/portal`  
Expected: stub text, no console errors.  
Run: `npm run typecheck`  
Expected: pass.

---

### Task 3: Generate hero still + still Aeri assets

**Files:**
- Create: `public/portal/hero.webp` (or `.png` if webp export unavailable — convert if needed)
- Create: `public/portal/aeri-still.webp` (transparent cutout preferred)
- Create: `src/features/portal-story/lib/corners.ts` — image size + `CARD_CORNERS`

**Interfaces:**
- Produces:
  - `export const HERO_SIZE = { w: number; h: number }`
  - `export const CARD_CORNERS: [number, number][]` — TL, TR, BR, BL in image pixels
  - `export const CARD_CENTER_Y = number` — fraction of image height for photo box top math (Portale used `0.5657`)

- [ ] **Step 1: Generate cinematic hero still**

Use Cursor `GenerateImage` with:
- Aspect ~16:9 or ~4096×2640 feel (tool: `16:9`)
- Soft indigo/pearl atmosphere (`#121f5c` / `#f5f8ff` / lilac mist)
- Tall rectangular glass portal/frame standing in the scene, clear inner opening
- No bank card, no desert, no Portale logo, no readable fake UI text
- Reference: `drafts/landing/assets/aeri-opal-approved-concept.png` for material mood only (frame is empty or soft glow inside — still Aeri composited in code)

Save into the project as `public/portal/hero.png` then convert to webp if tooling allows; otherwise serve PNG and update paths.

- [ ] **Step 2: Produce still Aeri**

Prefer exporting a transparent idle Aeri from existing assets (`docs/previews/aeri-refined-render.png` or brand/opal reference). Place at `public/portal/aeri-still.png`. Do not invent a new silhouette.

- [ ] **Step 3: Measure corners**

Open the hero image; record the four inner-glass corners in image pixels into `corners.ts`. Set `HERO_SIZE` to actual pixel dimensions. Compute `CARD_CENTER_Y` as average of corner Y / image height.

- [ ] **Step 4: Sanity check URLs**

Confirm `/portal/hero.webp` (or png) and `/portal/aeri-still.png` load in the browser.

---

### Task 4: Static layout components (desktop first)

**Files:**
- Create: `Words.tsx`, `Nav.tsx`, `Preloader.tsx`, `HeroCopy.tsx`, `Ready.tsx`, `Cursor.tsx` + matching `*.module.css`
- Create: `Portal.tsx` + `Portal.module.css` (static at `p=0`, `scale=1` for layout check)
- Modify: `Page.tsx` to compose layers

**Interfaces:**
- Consumes: `PortalState` ref from Page; hero/aeri object URLs or public paths; `CARD_CORNERS`
- Produces:
  - `Words({ text, className }: { text: string; className: string })` — splits on spaces; each word `inline-block` with `data-word`; preserve spaces as text nodes
  - `Nav({ theme, active }: { theme: "light" | "dark"; active: "idea" | "decisions" })`
  - `Portal({ state, heroUrl, aeriStillUrl }: …)` returns fragment/siblings: Media (z1) + Over (z3) OR Page places them; **spec:** Portal returns Media + Over siblings
  - `Ready` includes `data-ready` hooks and decision buttons that call `onMood(mood: AeriMood)`
  - All animated nodes expose `data-intro` / `data-ready` / `data-word` as listed in spec

**Copy (verbatim):**
- Badge: `Policy-first agent spending`
- H1: `Autonomy, without losing control.`
- Lead: `Aegora is financial governance for AI agents. Set policy, run preflight, require humans when needed, and keep evidence — before anything settles.`
- Primary: Explore the demo → `/preflight`
- Secondary: Sign in → `/login`
- Screen 2 lines: `Everything governed.` / `Before they spend.`
- Body: `Open a policy, preflight an agent intent, and arrive at ALLOW, REVIEW, or BLOCK with reasons you can keep — before any payment attempt.`
- Try a decision → `/preflight`
- Nav centre: The idea · How it works · Decisions (`#`); Sign in `/login`; Try demo `/preflight`

- [ ] **Step 1: Implement `Words`, `Nav`, `Preloader`, `HeroCopy`, `Cursor` with CSS Modules** matching Portale geometry using `calc(N * var(--u))` and Aegora tokens. Start intro-hidden elements at `opacity: 0`.

- [ ] **Step 2: Implement `Portal` static mapping**

Each mount: rAF loop reads `state`; at rest (`p=0`, `scale` may be 0 until motion) map planes with `quadToMatrix3d(652, 1024, baseCornersInLayerSpace)`. Photo box CSS from design (desktop formulas first). Still Aeri absolutely positioned inside light/portal plane or as sibling mapped with same matrix — prefer a child of the upright plane so it shares the transform.

- [ ] **Step 3: Implement `Ready` static layout** with live `<AeriMascot mood={mood} renderMode="auto" />`, decision strip wiring local React state only.

- [ ] **Step 4: Compose in `Page`**

Structure:

```tsx
<div className={`portalStory ${styles.root}`}>
  <Nav theme={theme} active={active} />
  <div> {/* pin spacer host — ScrollTrigger pins main inside */}
    <main className={styles.main} data-portal-main>
      <Preloader />
      <Portal state={stateRef.current} heroUrl={...} aeriStillUrl={...} />
      <HeroCopy />
      <Ready mood={mood} onMood={setMood} />
    </main>
  </div>
  <Cursor />
</div>
```

Note: `Portal` must render Media + Over as siblings with Over above HeroCopy — so either Portal returns a fragment and Page inserts HeroCopy between via slots, **or** Portal accepts `heroCopy` as children between layers. **Required approach:** Page renders:

```tsx
<main>
  <Preloader />
  <div className={styles.mediaSlot}>{/* Portal media only */}</div>
  <HeroCopy />
  <div className={styles.overSlot}>{/* Portal over only */}</div>
  <Ready />
</main>
```

Simplest faithful approach: `Portal` exports two components `PortalMedia` + `PortalOver` sharing one hook/context for state/refs, **or** single `Portal` with render props. **Pick:** one `Portal` component using React context internally:

```tsx
<PortalProvider state={stateRef}>
  <PortalMedia heroUrl aeriStillUrl />
  <HeroCopy />
  <PortalOver />
</PortalProvider>
```

Implement `PortalProvider` / `PortalMedia` / `PortalOver` in `Portal.tsx`.

- [ ] **Step 5: Visual check at 1440×900**

Run dev server; temporarily force `scale=1`, `face=1` in state for layout QA. Confirm frame light sits on glass; headline/CTA positions roughly match design intent; no horizontal scroll.

---

### Task 5: Mobile layout

**Files:**
- Modify: all `*.module.css` + `tokens.css` (`max-width: 1023px`)

- [ ] **Step 1: Apply mobile `--u` and Portale mobile rules** from the original prompt adapted to Aegora copy (headline may wrap to three lines; buttons flex 1; hide “Scroll for more”; Ready headlines reposition per spec formulas).

- [ ] **Step 2: Check 375×667 and 768×1024** — frame clear of nav; no overflow-x.

---

### Task 6: Motion M1 — loading + intro

**Files:**
- Modify: `Page.tsx`, `Preloader.tsx`

**Interfaces:**
- Consumes: `loadImages`, `createPortalState`, GSAP
- Produces: unlocked scroll after intro; `state.scale/face/flash` animated

- [ ] **Step 1: On mount**

```ts
history.scrollRestoration = "manual";
window.scrollTo(0, 0);
document.documentElement.dataset.portalLocked = "true"; // CSS: html[data-portal-locked] { overflow: hidden }
```

Cleanup: remove dataset; optionally restore `scrollRestoration`.

- [ ] **Step 2: Load** `/portal/hero…` + wait `document.fonts.load` for `400/500/300 1em` of display/body families actually used. Drive preloader counter with `gsap.quickTo` toward `progress * 0.9` (0.4s power1.out). Never go backwards.

- [ ] **Step 3: Intro timeline** (times from Portale M1), targeting `state` and `[data-intro]` / `[data-word]` / nav. End blur tweens with `clearProps: "filter"` (words: `filter,transform`). At 2.3s unlock + `ScrollTrigger.refresh()`.

- [ ] **Step 4: Reduced motion branch** — skip counter/zoom/blur/stagger; fade layers 0.4s power1.out after load.

- [ ] **Step 5: Wrap animations in `gsap.context((self) => { ... }, rootRef)` and revert on cleanup. Hash-link guard on `document`.

- [ ] **Step 6: Manual test** — hard refresh `/portal`: counter → grow → flicker → copy blur-in → scroll unlock. StrictMode: no duplicate listeners / stuck lock.

---

### Task 7: Motion M3 — portal scroll

**Files:**
- Modify: `Page.tsx`, `Portal.tsx` (rAF pipeline)

- [ ] **Step 1: Register plugin once**

```ts
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });
```

- [ ] **Step 2: Pin main**

```ts
const proxy = { p: 0 };
gsap.to(proxy, {
  p: 1,
  ease: "none",
  scrollTrigger: {
    trigger: mainEl,
    start: "top top",
    end: () => "+=" + window.innerHeight * 1.5,
    pin: true,
    scrub: 0.6,
    invalidateOnRefresh: true,
    onUpdate: () => {
      state.p = proxy.p;
      // hero translateY, ready fade, nav theme, M4 play/reverse thresholds
    },
  },
});
```

- [ ] **Step 3: Implement Portal rAF math** exactly as Portale (dolly `0.18`, turn `0..0.45`, grow `0.5..0.82` cubed, opacities). Use `corners.ts` sizes instead of 4096×2640 literals.

- [ ] **Step 4: Wire hero rise + Ready visibility + nav dark at p≥0.76**

- [ ] **Step 5: Manual test** — scrub forward/back; portal covers copy; reverse works; no React remove-child errors from pin.

---

### Task 8: Motion M4–M6 — Ready reveal, nav theme, cursor

**Files:**
- Modify: `Page.tsx`, `Ready.tsx`, `Cursor.tsx`, `Nav.tsx`

- [ ] **Step 1: Paused Ready timeline** — card/Aeri turn-in, word reveals, blur-ins per Portale M4; play at p≥0.8, reverse 2× when p&lt;0.74.

- [ ] **Step 2: Aeri float/tilt** — prefer GSAP on a wrapper around `AeriMascot` (not fighting Three.js internals): yoyo `yPercent` / small `rotation`; `quickTo` rotationX/Y from pointer. Disable when reduced motion.

- [ ] **Step 3: Decision strip** — sets mood only; helpers from `AERI_LABELS`; no fetch.

- [ ] **Step 4: Cursor** — `(hover:hover) and (pointer:fine)` only; ease 30% remaining / frame with dt independence; hide until first move / on mouseout without relatedTarget.

- [ ] **Step 5: Full QA checklist** from spec “Done when”.

- [ ] **Step 6: Run** `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`  
Expected: all green; `/` unchanged; `/portal` in build output.

---

### Task 9: Docs touch-up

**Files:**
- Modify: `docs/specs/2026-11-10-portal-story-landing-design.md` — set Status to `Implemented` when done
- Optional: one paragraph in `docs/AERI.md` under Website integration noting `/portal` experimental pin story

- [ ] **Step 1: Update status + note asset paths / measured corners in the spec**
- [ ] **Step 2: Do not commit unless the user asks**

---

## Self-review (plan vs spec)

| Spec requirement | Task |
| --- | --- |
| `/portal` draft island, `/` unchanged | 2, 4 |
| GSAP + CSS Modules + tokens | 2, 4–8 |
| Generated cinematic still + corners | 3 |
| Still Aeri in frame; live Aeri screen 2 | 3, 4, 8 |
| Dual headlines + decision strip moods | 4, 8 |
| Locked headline + CTAs | 4 |
| M1–M6 + reduced motion | 6–8 |
| StrictMode cleanup / pin wrapper / hash guard | 6–7 |
| quad math tested | 1 |
| Product truth / no fake nav pages | 4 Global Constraints |

No TBD placeholders remain. Types (`PortalState`, `segment`, moods) are consistent across tasks.

---

## Execution handoff

Plan complete and saved to `docs/plans/2026-11-10-portal-story-landing.md`.

**Two execution options:**

1. **Subagent-Driven (recommended)** — fresh subagent per task, review between tasks  
2. **Inline Execution** — run tasks in this session with checkpoints  

Which approach?
