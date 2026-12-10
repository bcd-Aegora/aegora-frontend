"use client";

import Link from "@/components/ui/HardLink";
import { useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="max-w-xl space-y-4">
      <h1 className="text-3xl">This page could not load</h1>
      <Notice tone="danger">
        This page failed to display. If you were deciding a payment, open Payments to check its
        state before you try again.
        {error.digest ? <span className="mt-1 block text-xs">Reference: {error.digest}</span> : null}
      </Notice>
      <div className="flex flex-wrap gap-2">
        <Button onClick={reset}>Try again</Button>
        <Link
          href="/overview"
          className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold text-brand-indigo underline underline-offset-2"
        >
          Back to overview
        </Link>
      </div>
    </section>
  );
}
