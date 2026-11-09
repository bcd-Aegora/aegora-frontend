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
    sub: "Agents can act. You keep the rules — budgets, trusted sellers, and when a person must review — before any payment.",
  },
  {
    mood: "idle",
    sky: "#edf3ff",
    kicker: "The idea",
    title: "Freedom needs boundaries.",
    sub: "An agent can buy APIs, data, and compute. You decide the max spend, who it can pay, and when someone must approve.",
    rows: [
      { label: "Set the limits", value: "Budgets and per-payment maximums" },
      { label: "Choose who to trust", value: "Verified sellers only, if you want" },
      { label: "Keep the context", value: "Policy version, decision, and outcome" },
    ],
  },
  {
    mood: "happy",
    sky: "#ece5ff",
    kicker: "Meet the moods",
    title: "See the feeling. Trust the rule.",
    sub: "Tap a state. AERI shows the moment; your policy still makes the call.",
  },
];

export type RoutePoint = { t: number; x: number; y: number; s: number };

// Hold AERI opposite the copy: hero right, boundaries left, expressions right.
export const DESKTOP_ROUTE: RoutePoint[] = [
  { t: 0, x: 0.73, y: 0.46, s: 1.12 },
  { t: 0.18, x: 0.73, y: 0.46, s: 1.05 },
  { t: 0.36, x: 0.25, y: 0.46, s: 0.95 },
  { t: 0.64, x: 0.25, y: 0.46, s: 0.95 },
  { t: 0.84, x: 0.74, y: 0.44, s: 1.02 },
  { t: 1, x: 0.74, y: 0.44, s: 1.02 },
];

export const MOBILE_ROUTE: RoutePoint[] = [
  { t: 0, x: 0.5, y: 0.25, s: 1 },
  { t: 0.5, x: 0.5, y: 0.25, s: 0.96 },
  { t: 1, x: 0.5, y: 0.25, s: 1 },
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
