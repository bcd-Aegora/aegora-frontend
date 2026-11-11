"use client";
// TEMPORARY: offscreen still exporter. Delete after exporting.
import { useEffect, useRef } from "react";
import { createAeriScene } from "@/components/aeri/createAeriScene";

export default function Page() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const orig = HTMLCanvasElement.prototype.getContext;
    // @ts-expect-error patch to keep the buffer readable
    HTMLCanvasElement.prototype.getContext = function (t: string, a: object) { return orig.call(this, t, { ...(a || {}), preserveDrawingBuffer: true }); };
    const params = new URLSearchParams(location.search);
    const scene = createAeriScene(ref.current!, () => {}, () => {});
    scene?.setMood((params.get("mood") as "idle") || "idle");
    scene?.setActive(false);
    HTMLCanvasElement.prototype.getContext = orig;
  }, []);
  return <canvas ref={ref} width={1400} height={1400} style={{ width: 700, height: 700, background: "#ccd" }} />;
}
