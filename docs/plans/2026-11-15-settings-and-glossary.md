# Settings cleanup and glossary in the command palette Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move the glossary out of Settings into read-only command-palette results, flatten Settings, and add an honest locked "Members and invites" panel.

**Architecture:** A pure `searchGlossary` feeds extra palette results; Settings is a presentational rewrite. No API, no new state beyond the palette's existing query.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Tailwind v4 tokens, `node:test` via `tsx --test`.

**Spec:** `docs/specs/2026-11-15-settings-and-glossary-design.md`

## Global Constraints

- Next.js 16 has breaking changes; check `node_modules/next/dist/docs/` before using unfamiliar APIs. Never read or print `.env` files.
- The palette stays navigation/read-only: a glossary result never performs an action and never navigates.
- State is never colour-only. One `h1` per page. Keyboard: arrows, Enter, Esc unchanged; options keep `role="option"` with unique ids.
- Settings visual rules: 12px panels (`rounded-xl`), 1px borders (`border border-ink/10`), no frosted glass (`glass*`), no `Card tone=...`. Do not restyle global components.
- The locked members panel must not invent dates, plans or features; it says plainly that it needs backend support that does not exist yet.
- Commit messages: no `Co-Authored-By` trailer, no Claude footer.
- After `tsc`/build run `git checkout -- tsconfig.tsbuildinfo next-env.d.ts`. Typecheck errors only inside gitignored `.next/types` are environmental; the bar is zero errors under `src/`.
- Do not touch unrelated uncommitted files.

---

### Task 1: searchGlossary (pure)

**Files:**
- Create: `src/lib/domain/searchGlossary.ts`, `src/lib/domain/searchGlossary.test.ts`

**Interfaces:**
- Consumes: `GLOSSARY` from `./glossary` (`Record<key, { term: string; meaning: string }>`).
- Produces: `type GlossaryHit = { id: string; term: string; meaning: string }`; `searchGlossary(query: string, limit?: number): GlossaryHit[]` (default limit 4).

- [ ] **Step 1: Write the failing test** `searchGlossary.test.ts`

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { searchGlossary } from "./searchGlossary";

test("empty or whitespace queries return nothing", () => {
  assert.deepEqual(searchGlossary(""), []);
  assert.deepEqual(searchGlossary("   "), []);
});

test("matches a term, case-insensitively, with the id, term and meaning", () => {
  const hits = searchGlossary("ANCHORED");
  assert.equal(hits[0].id, "anchored");
  assert.equal(hits[0].term, "Anchored hash");
  assert.match(hits[0].meaning, /blockchain/);
});

test("term matches come before meaning-only matches", () => {
  const hits = searchGlossary("policy");
  assert.equal(hits[0].term, "Policy");
  const meaningOnly = hits.findIndex((h) => !h.term.toLowerCase().includes("policy"));
  const lastTerm = hits.map((h) => h.term.toLowerCase().includes("policy")).lastIndexOf(true);
  assert.ok(meaningOnly === -1 || meaningOnly > lastTerm);
});

test("matches words that only appear in the meaning", () => {
  const ids = searchGlossary("blockchain").map((h) => h.id);
  assert.ok(ids.includes("network"));
});

test("no match returns an empty list", () => {
  assert.deepEqual(searchGlossary("zzzzqqq"), []);
});

test("results are capped by the limit and never repeat an entry", () => {
  const hits = searchGlossary("a", 3);
  assert.equal(hits.length, 3);
  assert.equal(new Set(hits.map((h) => h.id)).size, 3);
  assert.equal(searchGlossary("a").length <= 4, true);
});
```

- [ ] **Step 2: Run to verify it fails.** `npx tsx --test src/lib/domain/searchGlossary.test.ts` — expect FAIL (module not found).

- [ ] **Step 3: Implement** `searchGlossary.ts`

```ts
import { GLOSSARY } from "./glossary";

export type GlossaryHit = { id: string; term: string; meaning: string };

/**
 * Read-only lookup of the plain-language glossary. Term matches rank before meaning-only
 * matches. Explanations only: the backend defines what each word actually does.
 */
export function searchGlossary(query: string, limit = 4): GlossaryHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const entries: GlossaryHit[] = Object.entries(GLOSSARY).map(([id, entry]) => ({
    id,
    term: entry.term,
    meaning: entry.meaning,
  }));
  const byTerm = entries.filter((e) => e.term.toLowerCase().includes(q));
  const byMeaning = entries.filter((e) => !byTerm.includes(e) && e.meaning.toLowerCase().includes(q));
  return [...byTerm, ...byMeaning].slice(0, limit);
}
```

- [ ] **Step 4: Run test; expect PASS.** Also `npx tsc --noEmit 2>&1 | grep "^src"` (no output), `npx eslint src/lib/domain`.

- [ ] **Step 5: Commit.** Restore tsbuildinfo/next-env, then
`git add src/lib/domain/searchGlossary*.ts && git commit -m "feat(domain): add a read-only glossary search"`

---

### Task 2: Glossary results in the command palette

**Files:**
- Modify: `src/features/dashboard/CommandPalette.tsx`

**Interfaces:**
- Consumes: `searchGlossary`, `GlossaryHit` from `@/lib/domain/searchGlossary`.
- Produces: palette results are a union: page results (existing `Command`) then glossary results.

- [ ] **Step 1: Types and results.** Add `import { searchGlossary } from "@/lib/domain/searchGlossary";` and replace the `results` memo and `go` with:

```tsx
type Result =
  | { kind: "page"; id: string; command: Command }
  | { kind: "glossary"; id: string; term: string; meaning: string };
```
(place the type above the component) and inside the component:

```tsx
const results = useMemo<Result[]>(() => {
  const q = query.trim().toLowerCase();
  const pages = (q
    ? commands.filter((c) => `${c.label} ${c.hint} ${c.keywords}`.toLowerCase().includes(q))
    : commands
  ).map((command): Result => ({ kind: "page", id: command.id, command }));
  const terms = searchGlossary(query).map(
    (hit): Result => ({ kind: "glossary", id: `glossary:${hit.id}`, term: hit.term, meaning: hit.meaning }),
  );
  return [...pages, ...terms];
}, [commands, query]);
```

```tsx
const go = (result: Result | undefined) => {
  if (!result) return;
  dialog.current?.close();
  if (result.kind === "page") router.push(result.command.href);
};
```
`selected`, arrow-key and Enter handlers keep working unchanged (`go(results[selected])`).

- [ ] **Step 2: Input label and empty state.** Change the input `aria-label` to `"Search pages and glossary"` and the dialog `aria-label` stays `"Jump to a page"`. Change the empty message to `Nothing matches “{query}”. Try Approvals, Agents, Policies or a word like “policy”.`

- [ ] **Step 3: Render.** Replace the `results.map(...)` body with:

```tsx
{results.map((result, i) => {
  const active = i === selected;
  const base = `flex cursor-pointer gap-3 rounded-lg px-3 text-sm ${
    active ? "bg-brand-lilac-soft text-brand-indigo" : "text-ink"
  }`;
  if (result.kind === "glossary") {
    return (
      <li
        key={result.id}
        id={`${listId}-${i}`}
        role="option"
        aria-selected={active}
        onClick={() => go(result)}
        onMouseMove={() => setIndex(i)}
        className={`${base} items-start py-2.5`}
      >
        <span
          aria-hidden="true"
          className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-ice text-xs font-bold text-brand-indigo"
        >
          ?
        </span>
        <span className="min-w-0">
          <span className="block">
            {result.term}
            <span className="ml-2 text-xs text-brand-muted">Glossary</span>
          </span>
          <span className="block text-xs text-brand-muted">{result.meaning}</span>
        </span>
      </li>
    );
  }
  const command = result.command;
  return (
    <li
      key={result.id}
      id={`${listId}-${i}`}
      role="option"
      aria-selected={active}
      onClick={() => go(result)}
      onMouseMove={() => setIndex(i)}
      className={`${base} min-h-11 items-center`}
    >
      <span className={command.attention ? "text-warn-ink" : "text-brand-indigo"}>
        <NavIcon name={command.icon} />
      </span>
      <span className={command.attention ? "font-semibold" : ""}>{command.label}</span>
      <span className="ml-auto text-xs text-brand-muted">{command.hint}</span>
    </li>
  );
})}
```

- [ ] **Step 3b: Footer hint.** Change the footer text to `Up and down to move, Enter to open a page or close a glossary entry, Esc to close.`

- [ ] **Step 4: Verify.** `npx tsc --noEmit 2>&1 | grep "^src"` (none), `npx eslint src/features/dashboard`, `npm test`.

- [ ] **Step 5: Commit.** Restore tsbuildinfo/next-env, then
`git add src/features/dashboard/CommandPalette.tsx && git commit -m "feat(dashboard): answer glossary questions in the command palette"`

---

### Task 3: Settings page

**Files:**
- Modify: `src/features/dashboard/SettingsPage.tsx`

- [ ] **Step 1: Rewrite the component** (keep the exported name and `{ session }: { session: Session }` props; remove the `GLOSSARY` and `Card` imports; keep `Notice`, `PageHeader`, `StatusBadge`, `describeRole`, `ROLE_ORDER`):

```tsx
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { describeRole, ROLE_ORDER } from "@/lib/auth/roleCapabilities";
import type { Session } from "@/lib/auth/types";

const PANEL = "rounded-xl border border-ink/10 bg-white";

export function SettingsPage({ session }: { session: Session }) {
  const rows: [string, string][] = [
    ["Workspace ID", session.workspaceId],
    ["Signed in as", session.email],
    ["Role", session.role],
  ];
  const initials =
    session.workspaceName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase())
      .join("") || "A";
  return (
    <section className="space-y-6">
      <PageHeader title="Settings" description="Your workspace, your session and who can do what." />

      <div className={`${PANEL} flex flex-wrap items-center gap-4 p-5 sm:p-6`}>
        <span
          aria-hidden="true"
          className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-brand-indigo font-display text-xl font-bold text-white"
        >
          {initials}
        </span>
        <div className="min-w-[11rem] flex-1">
          <p className="text-xs font-semibold tracking-wide text-brand-muted uppercase">Workspace</p>
          <h2 className="font-display text-2xl font-bold tracking-tight break-words text-brand-indigo">
            {session.workspaceName}
          </h2>
          <p className="mt-0.5 text-sm break-words text-brand-muted">{session.email}</p>
        </div>
        <StatusBadge tone="neutral">Demo session</StatusBadge>
      </div>

      <dl className={`${PANEL} divide-y divide-ink/10`}>
        {rows.map(([label, value]) => (
          <div key={label} className="grid gap-0.5 px-4 py-3 sm:grid-cols-[11rem_1fr] sm:gap-4">
            <dt className="text-sm text-brand-muted">{label}</dt>
            <dd className="min-w-0 text-sm font-semibold break-words">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="space-y-3">
        <h2 className="font-display text-lg font-semibold tracking-tight">Who can do what</h2>
        <p className="text-sm text-brand-muted">
          Read from the same permission list the console uses. The backend makes the final decision.
        </p>
        <ul className="grid gap-3 sm:grid-cols-2">
          {ROLE_ORDER.map((role) => {
            const described = describeRole(role);
            const mine = role === session.role;
            return (
              <li key={role} className={`${PANEL} p-4 ${mine ? "ring-1 ring-brand-indigo/40" : ""}`}>
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                  {described.label}
                  {mine ? <StatusBadge tone="success">Your role</StatusBadge> : null}
                </p>
                <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-brand-muted">
                  {described.abilities.map((ability) => (
                    <li key={ability}>{ability}</li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </div>

      <section aria-labelledby="members-title" className={`${PANEL} space-y-2 p-5`}>
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="members-title" className="font-display text-lg font-semibold tracking-tight">
            Members and invites
          </h2>
          <StatusBadge tone="neutral">Not available yet</StatusBadge>
        </div>
        <p className="text-sm text-brand-muted">
          Adding people and changing their roles needs backend support that does not exist yet, so there are no
          controls here. Until then, roles come from the session you signed in with.
        </p>
      </section>

      <Notice>
        Wallet private keys are never shown or stored in the browser. This is a demo session. The role shown here
        only changes what the screen displays; the backend decides what you may actually do.
      </Notice>
    </section>
  );
}
```

- [ ] **Step 2: Verify.** `npx tsc --noEmit 2>&1 | grep "^src"` (none), `npx eslint src/features/dashboard`, `npm test`. Confirm with `grep -rn "SettingsPage" src` that the route still compiles, and that `GLOSSARY` is still imported by `Term.tsx`.

- [ ] **Step 3: Commit.** Restore tsbuildinfo/next-env, then
`git add src/features/dashboard/SettingsPage.tsx && git commit -m "feat(settings): drop the glossary, flatten the page and add a locked members panel"`

---

### Task 4: Browser verification (controller)

Demo mode (Settings needs no API; start `NEXT_PUBLIC_API_BASE_URL= npm run dev -- -p 3100` from Git Bash). Check:
- Ctrl+K, type "policy": page results first (Spending rules), then glossary results with meanings; Enter on a glossary result closes the palette and stays on the page; Esc closes; arrow keys move through both kinds; "zzzz" shows the empty message.
- Settings: no glossary section, locked members panel present, role table, one h1, no console errors.
- 390px width: no new horizontal scroll on Settings or in the palette.
Record results; failures go through the fix loop.
