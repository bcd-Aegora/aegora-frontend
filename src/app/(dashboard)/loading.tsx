export default function Loading() {
  return (
    <div role="status" aria-live="polite" className="space-y-5 motion-safe:animate-pulse">
      <span className="sr-only">Loading…</span>
      <div className="h-9 w-48 rounded-lg bg-brand-indigo/10" />
      <div className="h-4 w-80 max-w-full rounded bg-brand-indigo/10" />
      <div className="grid gap-3 min-[560px]:grid-cols-3">
        <div className="h-28 rounded-xl bg-brand-indigo/10" />
        <div className="h-28 rounded-xl bg-brand-indigo/10" />
        <div className="h-28 rounded-xl bg-brand-indigo/10" />
      </div>
    </div>
  );
}
