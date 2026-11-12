## Companion interactions

AERI blinks occasionally and holds its clicked greeting for 900ms. On account pages, the form shares only idle, typing, or password-visible state with the mascot. AERI leans toward the form while typing and looks away when the password is revealed. Field values are never passed to the companion. The greeting is keyboard accessible. Reduced motion suppresses movement, and the account-stage animation pauses in hidden tabs.

## Website integration

The shared Three.js scene now loads `/aeri/aeri.glb` and uses its authored shell, ribbon, and idle eye geometry on the landing, login, and signup pages. Runtime materials use `public/aeri/palette.json`. Procedural geometry serves as a loading/network fallback. Scroll, pointer tracking, and decision expressions remain controlled by the website. The canvas `data-model` attribute reports `blender-glb` after successful loading.

The experimental `/portal` route (`src/features/portal-story/`) is a separate scroll-pinned two-screen story: a still Aeri cutout (`/portal/aeri-still.webp`) rides inside a measured glass frame on the hero still (`/portal/hero.jpg`, corners in `lib/corners.ts`), then screen 2 uses live `AeriMascot` with the same illustrative Allow / Review / Block moods. The main marketing landing (`/`) keeps native scroll and is unchanged until `/portal` is explicitly promoted.

## Rendering refinement

The live model uses a surface-normal shader for a cyan/lilac edge glow. Eye materials render in the transparent pass to keep them out of the shell transmission buffer, preventing duplicated refracted eyes. Scroll turns finish between reading positions; pointer tracking is subtle across the page and stronger over the character. This remains a procedural approximation; matching the source artwork exactly requires a professionally authored model and material setup.

## Latest approved appearance

The latest user reference supersedes the round white-eyed orb: AERI now has a swept teardrop crest, ice-blue/lilac translucent shell, glossy indigo capsule eyes and a wider internal ribbon. Allow uses cyan and smiling eyes; Review uses amber and horizontal eyes; Block uses rose and inward-slanted eyes. Existing real-3D scroll and pointer motion remains in place. The procedural model approximates the supplied rendered artwork rather than displaying it as a flat image.

## Current landing character (November 2026)

The marketing page now defaults to a procedural Three.js orb with a round opal shell and white curved eyes, following the latest round-character reference. It does not use the brand PNG as its main character. A CSS orb appears during loading or WebGL failure. The PNG remains for branding and the favicon.

Scroll scrubs two full rotations and a route alternating across desktop chapters; accompanying text switches sides. Pointer movement tilts the mesh, and clicking changes expression. Reduced motion keeps a static 3D render. The motion toggle pauses animation, and background/offscreen rendering stops. Mobile uses a smaller route with text-overlap fading.

# AERI mascot and landing story

AERI now has two implementations of the same character: an immediate layered vector and a real, locally generated Three.js model. The approved reference is `drafts/landing/assets/aeri-opal-approved-concept.png`. Both versions are original code interpretations of that artwork, rather than a pixel-identical reproduction of the rendered concept sheet.

## Experience

- The landing story keeps native scrolling and eight semantic sections. One character follows a bounded route alongside the copy. Mobile reserves the upper area for AERI and fades the character when scrolling text crosses it.
- Mouse movement over AERI tilts the body and tracks the eyes. Clicking, tapping or keyboard-activating the character previews a friendly expression. Allow, Review and Block controls select expressions until the next chapter.
- Layered/3D controls explicitly select the renderer. Auto mode starts with vectors, then loads Three.js on capable devices. Save-Data, up to four hardware threads, or up to 4 GB reported device memory select the lighter version automatically. Explicit 3D selection overrides those performance hints.
- System reduced motion always selects the layered version and sequential page layout. Motion off freezes the character in a stable pose while preserving expression controls and normal page scrolling.
- With JavaScript unavailable, the vector mascot and the complete story are server rendered; interactive controls stay disabled.

## Implementation

`src/components/aeri/AeriMascot.tsx` owns fallback, renderer selection and the shared mood interface. Its default is layered, so the existing authentication screens also get the repaired character without loading Three.js.

`createAeriScene.ts` builds a deformed sphere for the asymmetric body, a twisted band inside it, and modeled eyes. Physical materials provide transmission, clearcoat and iridescence. A generated room environment supplies studio reflections; no external texture, GLB, generation service or runtime asset request is needed. The early scroll sequence turns the actual mesh through one full rotation.

`src/features/marketing/useMarketingMotion.ts` maps scroll progress to the route in `chapters.ts`, with elapsed-time smoothing. Ref updates write transforms directly rather than rerendering React each frame. React tracks discrete chapter, expression and preference changes.

Rendering resolution is capped at 1.5 device pixels. Animation stops when the document is hidden or the canvas leaves the viewport. Scene teardown releases geometries, materials, environment targets, observers, event listeners and the renderer. WebGL creation failures and context loss reveal layered AERI.

All decision examples are illustrative. This change sends no transactions, calls no backend policy service, and changes no authentication rules.

## Verification

- ESLint and TypeScript checks; optimized Next.js production build including `/`, `/login` and `/signup`.
- 2,002 sampled route positions checked for finite coordinates, safe route bounds and the Allow → Review → Block sequence.
- Desktop and 390 × 844 browser inspection: actual 3D canvas, layered mode, all three expression controls, native anchor navigation, motion-off feedback, and no mobile horizontal overflow.
- Shared layered mascot inspected on the sign-in screen; signup remains the existing draft flow.
- Reduced-motion, Save-Data, no-WebGL and context-loss paths reviewed in code. Browser automation did not emulate an OS reduced-motion setting or force GPU context loss. Hover smoothness and frame rate still warrant checking on physical phones and lower-powered GPUs.

Preview captures live in `docs/previews/`. They are browser screenshots of this implementation. The external reference sites supplied interaction inspiration only; no reference-site media is bundled.

## Terms

- **Layered:** separate vector shapes for shell, ribbon, reflections and face, moved to suggest depth.
- **Procedural model:** three-dimensional geometry created by code rather than loaded from a model file.
- **WebGL:** the browser graphics API used by Three.js for GPU rendering.
- **Iridescence:** a material effect whose apparent color changes with viewing angle.
