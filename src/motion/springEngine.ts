/**
 * Shared DesignBookmark Motion spring engine ported verbatim to TypeScript.
 * Uses symplectic Euler springs with 4x sub-stepping inside a single shared rAF loop,
 * simulation-time timers, CSS token readers, and dynamic prefers-reduced-motion support.
 */

export interface SpringState {
  x: number;
  v: number;
  t: number;
  k: number;
  c: number;
}

export interface MotionTimer {
  t: number;
  fn: () => void;
}

export interface MotionSubscriber {
  frame: (dt: number) => void;
  render: () => void;
}

let reduceMotion =
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
  const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
  const onChange = (e: MediaQueryListEvent) => {
    reduceMotion = e.matches;
  };
  mql.addEventListener?.("change", onChange);
}

export const isReducedMotion = (): boolean => reduceMotion;

export const S = (x: number, k = 400, c = 30): SpringState => ({
  x,
  v: 0,
  t: x,
  k,
  c: reduceMotion ? 2 * Math.sqrt(k) : c,
});

export const tune = (s: SpringState, k: number, c: number): void => {
  s.k = k;
  s.c = reduceMotion ? 2 * Math.sqrt(k) : c;
};

export const step = (s: SpringState, dt: number): void => {
  if (reduceMotion) {
    s.x = s.t;
    s.v = 0;
    return;
  }
  const a = -s.k * (s.x - s.t) - s.c * s.v;
  s.v += a * dt;
  s.x += s.v * dt;
};

export const clamp = (v: number, a: number, b: number): number =>
  Math.max(a, Math.min(b, v));

export const token = (name: string, fallback = ""): string => {
  if (typeof document === "undefined") return fallback;
  return (
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() ||
    fallback
  );
};

export const num = (name: string, fallback: number): number => {
  const parsed = parseFloat(token(name, String(fallback)));
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const springToken = (
  name: string,
  fallback: string
): [number, number] => {
  const parts = token(name, fallback).split(/\s+/).map(Number);
  return [parts[0] || 400, parts[1] || 30];
};

const timers: MotionTimer[] = [];
const comps: MotionSubscriber[] = [];
let rafId: number | null = null;
let last = typeof performance !== "undefined" ? performance.now() : 0;

export const after = (sec: number, fn: () => void): MotionTimer => {
  const t: MotionTimer = { t: sec, fn };
  timers.push(t);
  ensureLoopRunning();
  return t;
};

export const cancel = (t: MotionTimer | null | undefined): void => {
  if (!t) return;
  const i = timers.indexOf(t);
  if (i > -1) timers.splice(i, 1);
};

function loop(now: number): void {
  if (comps.length === 0 && timers.length === 0) {
    rafId = null;
    return;
  }

  const dt = Math.min((now - last) / 1000, 1 / 30);
  last = now;

  for (let i = timers.length - 1; i >= 0; i--) {
    if ((timers[i].t -= dt) <= 0) {
      const [item] = timers.splice(i, 1);
      item.fn();
    }
  }

  const sub = 4;
  for (let k = 0; k < sub; k++) {
    for (let i = 0; i < comps.length; i++) {
      comps[i].frame(dt / sub);
    }
  }
  for (let i = 0; i < comps.length; i++) {
    comps[i].render();
  }

  rafId = requestAnimationFrame(loop);
}

function ensureLoopRunning(): void {
  if (typeof requestAnimationFrame === "undefined") return;
  if (rafId === null) {
    last = performance.now();
    rafId = requestAnimationFrame(loop);
  }
}

export const register = (comp: MotionSubscriber): (() => void) => {
  comps.push(comp);
  ensureLoopRunning();
  return () => {
    const idx = comps.indexOf(comp);
    if (idx > -1) comps.splice(idx, 1);
  };
};
