import Link from "@/components/ui/HardLink";
import { BrandWordmark } from "@/components/brand/BrandWordmark";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center bg-brand-pearl px-6 text-center text-ink">
      <div className="max-w-md space-y-5">
        <div className="flex justify-center">
          <BrandWordmark />
        </div>
        <h1 className="text-4xl">Page not found</h1>
        <p className="text-brand-muted">
          That address does not lead anywhere. Check the link, or head back.
        </p>
        <div className="flex flex-wrap justify-center gap-3 text-sm font-semibold">
          <Link
            href="/overview"
            className="inline-flex min-h-11 items-center rounded-lg bg-brand-indigo px-4 text-white hover:bg-brand-indigo-hover"
          >
            Go to console
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-11 items-center rounded-lg border border-brand-indigo/20 bg-white px-4 text-brand-indigo hover:bg-brand-ice"
          >
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
