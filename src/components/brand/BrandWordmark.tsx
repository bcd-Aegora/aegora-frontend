"use client";

import Image from "next/image";
import { useId } from "react";

/** Supplied AERI asset with a live, accessible wordmark and its lilac ribbon accent. */
export function BrandWordmark({
  tone = "dark",
  markOnlyOnNarrow = false,
}: {
  tone?: "dark" | "light";
  /** Show only the mark below 520px, for crowded headers. */
  markOnlyOnNarrow?: boolean;
}) {
  const gradientId = useId().replace(/:/g, "");
  return (
    <span className={`inline-flex max-w-full items-center gap-1.5 sm:gap-[7px] ${tone === "light" ? "text-brand-pearl" : "text-brand-indigo"}`}>
      <Image
        src="/aeri/aegora-brand-mark.png"
        width={42}
        height={42}
        alt=""
        className="h-7 w-7 object-contain sm:h-[38px] sm:w-[38px]"
      />
      <span
        className={`font-body text-[1.35rem] font-medium leading-none tracking-tight sm:text-[1.65rem] lg:text-[1.95rem] ${
          markOnlyOnNarrow ? "hidden min-[520px]:inline" : ""
        }`}
      >
        aego
        <span className="relative">
          r
          <svg
            className="pointer-events-none absolute top-[0.18em] right-[-0.07em] h-[0.6em] w-[0.48em]"
            viewBox="0 0 24 30"
            aria-hidden="true"
          >
            <path
              d="M2 28C5 15 10 3 23 4L19 12C12 10 9 20 7 28Z"
              fill={`url(#${gradientId})`}
            />
            <defs>
              <linearGradient
                id={gradientId}
                x1="2"
                y1="28"
                x2="23"
                y2="4"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#849eea" />
                <stop offset=".55" stopColor="#bd8ef0" />
                <stop offset="1" stopColor="#dbc3ff" />
              </linearGradient>
            </defs>
          </svg>
        </span>
        a
      </span>
    </span>
  );
}
