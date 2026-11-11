# Portal story landing (`/portal`) — design

- Status: Implemented (combined `/` home; pin-aware scroll + CTA polish 2026-11-11)
- Date: 2026-11-10
- Repo: `aegora-frontend`
- Source inspiration: Uberdesigner “Portale” two-screen GSAP portal prompt
- Product truth: Aegora docs + `DESIGN.md` + ADR-0009 (ALLOW / REVIEW / BLOCK)

## Goal

Ship an experimental draft route that keeps Portale’s pinned scroll portal feel, but is fully Aegora: brand colors, locked headline, Aeri mascot, and decision vocabulary. `/` stays unchanged until this route is explicitly promoted.

## Decisions (locked)

| Topic | Choice |
| --- | --- |
| Location | Draft route inside `aegora-frontend` |
| Portal object | Hybrid: glass frame turns/grows; Aeri rides inside |
| Hero scene | Generated cinematic still (glass frame in indigo/pearl atmosphere) |
| Aeri in scroll | Still image glued in the frame |
| Aeri on screen 2 | Live `AeriMascot` (GLB / layered fallback) |
| Screen 2 content | Dual headlines + body/CTAs + Allow/Review/Block strip |
| Hero headline | Locked: “Autonomy, without losing control.” |
| Implementation style | Portale-faithful feature island (GSAP + CSS Modules) |

## Non-goals

- Replacing `/` or changing `MarketingFilm`
- Invented metrics, customers, certifications, or live settlement claims
- Full Three.js Aeri inside the distorting `matrix3d` portal
- Editing global `DESIGN.md` “no scroll hijacking” for the main site (this route is explicitly experimental and documented here)

---

## Architecture

**Route:** `/portal`

**App entry:** thin `src/app/portal/page.tsx` (+ optional route `layout.tsx` that omits dashboard chrome).

**Feature island:** `src/features/portal-story/`

```
portal-story/
  Page.tsx (+ Page.module.css)       loading, intro, ScrollTrigger, nav theme
  Portal.tsx (+ Portal.module.css)   still, frame light, portal planes, still Aeri
  Preloader.tsx
  HeroCopy.tsx
  Ready.tsx                          screen 2 + decision strip + live Aeri
  Nav.tsx
  Words.tsx
  Cursor.tsx
  lib/quad.ts
  lib/loadImages.ts
  styles/tokens.css                  Portale --u scale + Aegora color mapping
  styles/global.css                  route-scoped reset/base (imported by Page)
  assets/                            generated hero still + still-Aeri cutout refs
```

**Dependencies:** add `gsap` (ScrollTrigger from same package). Reuse existing `@/components/aeri/AeriMascot` and brand mark from `public/aeri/`.

**State ownership (Portale model):**
- `Page` owns loading, intro timeline, scroll proxy `p`, nav theme
- Mutable `PortalState = { scale, face, flash, p }` written by GSAP/ScrollTrigger; `Portal` reads each rAF
- Animate via `data-*` attributes, not CSS Module class names
- Pin wrapper: plain `<div>` around `<main>` so React never removes ScrollTrigger’s spacer node
- StrictMode-safe cleanup: `gsap.context().revert()`, ignore stale loads, cancel rAF/listeners
- Document click: `preventDefault` for `a[href="#"]` while mounted

---

## Visual system

### Design scale

Keep Portale’s `--u` design-pixel system (desktop 1440×900 basis; mobile `<1024` uses 415×900 basis; shrink when `svh < 760`).

### Color mapping (Portale role → Aegora)

| Role | Aegora value |
| --- | --- |
| white / page | `#FFFFFF` / pearl `#f5f8ff` |
| ink | `#192b78` (brand-indigo); deep ink `#121f5c` for atmosphere |
| steel / accent | lilac `#cab2f6` (wordmark wash, “More”) with cyan `#a4e8f6` highlights |
| glass | indigo-tinted translucent fill + white edge/shine |
| grey secondary | `#526492` (brand-muted) |
| semantic | ALLOW cyan · REVIEW amber · BLOCK rose (labels never color-only) |

### Typography

**Use brand fonts** (not Geist): Bricolage Grotesque for display, Hanken Grotesk for body/UI — already in the app. Keep Portale’s size/leading/tracking *structure* and `--fit` / `--fit-display` idea so the two-screen layout still lands; retune fit factors once against Bricolage/Hanken metrics (start from Portale’s 0.93 / 0.915 and adjust if overflow).

Cap-trim: prefer `text-box: trim-both cap alphabetic` with `@supports not` margins as in Portale.

### Layout layers (z)

Preloader → Media (1) → Hero copy (2) → Over/portal (3) → Ready (4) → Nav (20) → Cursor (30). Same absolute inset stacking and pin as Portale.

---

## Assets

| Asset | Plan |
| --- | --- |
| Hero cinematic still | **Shipped:** `public/portal/hero.jpg` (1280×720), served as `/portal/hero.jpg`. Inner glass opening measured in `src/features/portal-story/lib/corners.ts`: `CARD_CORNERS` TL `[538, 116]`, TR `[741, 116]`, BR `[741, 613]`, BL `[538, 613]`; `CARD_CENTER_Y ≈ 0.506` (mean corner Y ÷ 720). |
| Still Aeri (in frame) | **Shipped:** `public/portal/aeri-still.png`, served as `/portal/aeri-still.png` — idle cutout glued in the frame opening during scroll. |
| Screen 2 Aeri | Existing `AeriMascot` (`renderMode="auto"`) |
| Brand mark | `public/aeri/aegora-brand-mark.png` (nav) |
| Wordmark wash | CSS/text or soft “aegora”/“AERI” wash at ~10–15% opacity (lilac/steel-analogue) — no Portale SVG |

Preload hero (+ any second large still) with `fetch` + byte progress per Portale `loadImages` pattern.

---

## Screen 1 — Hero

**Scene:** generated still + glass-frame light plane + still Aeri inside opening + portal rim/fill in Over layer.

**Copy (perfected against live marketing):**

- Badge: `Policy-first agent spending`
- Headline (locked, two lines on desktop as layout needs): `Autonomy, without losing control.`
- Lead: `Aegora is financial governance for AI agents. Set policy, run preflight, require humans when needed, and keep evidence — before anything settles.`
- Primary CTA: `Explore the demo` → `/preflight`
- Secondary CTA: `Sign in` → `/login`

**Nav (no fake Pricing/Support pages):**

- Brand home → `/` (or `#` top of portal — prefer `/` only from logo if leaving draft is OK; logo → `/`, wordmark area stays on `/portal`)
- Centre pill: `The idea` · `How it works` · `Decisions` (href `#` with preventDefault, or in-page anchors if we add ids)
- Active: `The idea` on screen 1; `Decisions` on screen 2 (cross-fade 400ms with theme)
- Right: `Sign in` → `/login`; `Try demo` → `/preflight`
- Theme: white over photo → indigo on screen 2 (M5)

---

## Screen 2 — Ready

**Headlines (display, Portale dual-line structure):**

- `Everything governed.` (under / behind card zone)
- `Before they spend.` (over zone)

**Body:** `Open a policy, preflight an agent intent, and arrive at ALLOW, REVIEW, or BLOCK with reasons you can keep — before any payment attempt.`

**CTAs:**

- Primary: `Try a decision` → `/preflight`
- “More” pill: scroll hint / `#` (no invented destination)
- `Scroll for more ↓` analogue: optional; hide on mobile like Portale

**Live Aeri:** floats between headlines (Portale float/tilt on the mascot root). Default mood `idle`.

**Decision strip (compact, illustrative only):**

| Control | `AeriMood` | One-line helper (from `AERI_LABELS`) |
| --- | --- | --- |
| Allow | `happy` | ALLOW · Happy and ready |
| Review | `calm` | REVIEW · Waiting for a human |
| Block | `shut` | BLOCK · Request stopped |

Does **not** call preflight APIs, mutate policy, or claim settlement. Same product rule as the main marketing demo: illustrative expression only.

---

## Motion

Portale timings and fractions unless noted:

1. **M1** — load fonts + images, counter to 100, photo/portal scale-in, frame light flicker, blur-in nav/badge/words/buttons/lead; unlock scroll; `ScrollTrigger.refresh()`
2. **M2** — frame light at rest glued via same `matrix3d` as portal
3. **M3** — pin `<main>`, scrub `p` 0→1 over `1.5 * innerHeight`, camera dolly / turn / grow / opacities; hero rises; Ready fades ~0.8; nav dark ≥0.76; M4 play/reverse thresholds as Portale
4. **M4** — Ready reveal; live Aeri float + pointer tilt; decision strip blur-in with other UI
5. **M5** — nav theme + active link
6. **M6** — custom cursor (fine pointer only)

**Reduced motion:** Portale reduce path — no counter/zoom/portal; crossfade screens; no float/tilt; cursor may remain.

**Note vs `DESIGN.md`:** main `/` keeps native scroll and bounded Aeri. `/portal` is the intentional scroll-pin experiment.

---

## Implementation notes (Next.js adaptation)

- Client components for GSAP/`Page`; keep route shell minimal
- Import feature `tokens.css` / `global.css` from the feature entry so the rest of the app is untouched
- `history.scrollRestoration = "manual"` only while `/portal` is mounted; restore on unmount
- Lock `html` overflow during intro; clear on unlock/unmount
- Do not use `backdrop-filter` prefixes by hand
- Verify at 1440×900, 1280×720, 1920×1080, 768×1024, 375×667 — glass frame clear of nav; no horizontal scroll; no console errors

---

## Build order

1. Scaffold route + feature folder + install `gsap`
2. Tokens + static layout (desktop), portal mapping at `p = 0`
3. Mobile layout
4. Generate hero still + still-Aeri; set `CARD_CORNERS`
5. M1 → M3 → M4 → M5/M6
6. Wire decision strip moods
7. Reduced motion + QA checklist

## Done when

- [x] `/` unchanged; `/portal` renders the two-screen story
- [x] Portal frame + still Aeri track through pin/scrub; screen 2 shows live Aeri
- [x] Copy and CTAs match this spec; ALLOW/REVIEW/BLOCK strip is illustrative only
- [x] Brand colors/fonts; no Portale bank/relocation copy left
- [ ] Reduced motion path works; no horizontal scroll; no console errors
- [ ] Verified at 1440×900, 1280×720, 1920×1080, 768×1024, 375×667 (glass frame clear of nav)

> Note: Task 8 only smoke-tested a single ~557×1519 viewport. Full viewport matrix, console, and reduced-motion QA have **not** been completed yet; the unchecked boxes above remain open.

Corner constants and hero dimensions live in `src/features/portal-story/lib/corners.ts` (`HERO_SIZE`, `HERO_SRC`, `AERI_STILL_SRC`, `CARD_CORNERS`, `CARD_CENTER_Y`).

## Make it yours later

- Promote `/portal` → `/` only after explicit approval
- Swap generated still; retune corners
- Split secondary CTA to console login when product wants that distinction
- Optional: add real in-page sections for nav anchors
