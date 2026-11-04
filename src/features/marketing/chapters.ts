import type { AeriMood } from "@/components/aeri/types";

export type Chapter = {
  mood: AeriMood;
  sky: string;
  light?: boolean;
  kicker?: string;
  stack?: string;
  title: string;
  titleHtml?: "grad";
  sub?: string;
  rows?: { label: string; value: string }[];
  gate?: boolean;
};

export const CHAPTERS: Chapter[] = [
  {
    mood: "idle",
    sky: "#e5efff",
    kicker: "Meet AERI",
    title: "Autonomy, without losing control.",
    sub: "Give agents room to act. Keep every payment governed, accountable, and verifiable.",
  },
  {
    mood: "idle",
    sky: "#edf3ff",
    stack: "Supporting agents, before a payment can settle.",
    title: "Aegora decides.",
    titleHtml: "grad",
    sub: "An agent proposes a payment. Aegora evaluates the request against its pinned policy before settlement can proceed.",
  },
  {
    mood: "idle",
    sky: "#e4e9ff",
    kicker: "Before the rail",
    title: "Control before settlement.",
    sub: "Make the boundaries explicit: who the agent can pay, how much it can request, and when a person needs to review it.",
    rows: [{ label: "01 · Propose", value: "An agent submits a payment request" }, { label: "02 · Evaluate", value: "The pinned policy determines the decision" }, { label: "03 · Resolve", value: "Allow, request review, or block" }],
  },
  {
    mood: "happy",
    sky: "#e6f5ff",
    kicker: "01 · Policy v3",
    title: "Allow",
    sub: "Demo: ResearchBot requests a verified API for 25 USDC on a test network. The request matches the sample policy. No funds are sent.",
  },
  {
    mood: "calm",
    sky: "#f1edff",
    kicker: "02 · Approval line",
    title: "Review",
    sub: "An illustrative request crosses a human approval threshold. A reviewer must decide before payment can proceed.",
  },
  {
    mood: "shut",
    sky: "#efe7ff",
    gate: true,
    kicker: "03 · Fail closed",
    title: "Block",
    sub: "Wrong recipient, paused agent, or an expired policy. Settlement does not happen.",
  },
  {
    mood: "idle",
    sky: "#e3edff",
    kicker: "What remains",
    title: "Before money moves.",
    rows: [
      { label: "Who decides", value: "Aegora, on the pinned policy" },
      { label: "Over the limit", value: "Review, or block" },
      { label: "A retry", value: "A request identifier links retries" },
      { label: "Afterward", value: "Policy version, decision, receipt" },
    ],
  },
  {
    mood: "idle",
    sky: "#edf3ff",
    kicker: "The seat",
    title: "Settlement waits.",
    sub: "The agent can ask. Aegora keeps the policy version with the decision.",
  },
];

export type RoutePoint = { t: number; x: number; y: number; s: number };

export const DESKTOP_ROUTE: RoutePoint[] = [
  { t: 0, x: 0.72, y: 0.48, s: 1.22 },
  { t: 0.14, x: 0.24, y: 0.4, s: 0.78 },
  { t: 0.28, x: 0.76, y: 0.54, s: 1.18 },
  { t: 0.42, x: 0.7, y: 0.36, s: 0.96 },
  { t: 0.55, x: 0.24, y: 0.44, s: 1.12 },
  { t: 0.68, x: 0.72, y: 0.3, s: 0.84 },
  { t: 0.8, x: 0.26, y: 0.44, s: 0.98 },
  { t: 1, x: 0.74, y: 0.42, s: 1.14 },
];

export const MOBILE_ROUTE: RoutePoint[] = [
  { t: 0, x: 0.52, y: 0.26, s: 1.12 },
  { t: 0.25, x: 0.6, y: 0.27, s: 0.92 },
  { t: 0.5, x: 0.44, y: 0.26, s: 1.02 },
  { t: 0.75, x: 0.58, y: 0.28, s: 0.94 },
  { t: 1, x: 0.5, y: 0.26, s: 1.08 },
];

export function sampleRoute(t: number, mobile: boolean): RoutePoint {
  const route = mobile ? MOBILE_ROUTE : DESKTOP_ROUTE;
  let a = route[0];
  let b = route[route.length - 1];
  for (let i = 0; i < route.length - 1; i++) {
    if (t >= route[i].t && t <= route[i + 1].t) {
      a = route[i];
      b = route[i + 1];
      break;
    }
  }
  const u = Math.min(1, Math.max(0, (t - a.t) / Math.max(0.0001, b.t - a.t)));
  const e = u * u * (3 - 2 * u);
  return {
    t,
    x: a.x + (b.x - a.x) * e,
    y: a.y + (b.y - a.y) * e,
    s: a.s + (b.s - a.s) * e,
  };
}

export function mixHex(a: string, b: string, u: number): string {
  const to = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const A = to(a);
  const B = to(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * u)).join(",")})`;
}
