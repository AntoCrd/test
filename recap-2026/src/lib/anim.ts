import { Easing, interpolate, spring, SpringConfig } from "remotion";
import type { Rect } from "../layout";

// Courbes douces, jamais linéaires.
export const easeOut = Easing.bezier(0.22, 1, 0.36, 1);
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
export const easeIn = Easing.bezier(0.5, 0, 0.75, 0);

/** Progression 0..1 entre t0 et t1 (secondes), avec easing. */
export const prog = (t: number, t0: number, t1: number, easing: (n: number) => number = easeOut) =>
  interpolate(t, [t0, t1], [0, 1], { easing, extrapolateLeft: "clamp", extrapolateRight: "clamp" });

/** Ressort démarrant à t0 (secondes). */
export const spr = (t: number, t0: number, fps: number, config: Partial<SpringConfig> = {}) =>
  t <= t0 ? 0 : spring({ frame: (t - t0) * fps, fps, config: { damping: 18, stiffness: 120, mass: 1, ...config } });

export const SOFT: Partial<SpringConfig> = { damping: 200, stiffness: 90 }; // sans rebond
export const POP: Partial<SpringConfig> = { damping: 13, stiffness: 140 }; // petit rebond
export const SNAPPY: Partial<SpringConfig> = { damping: 26, stiffness: 260 };

export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
export const lerpRect = (a: Rect, b: Rect, p: number): Rect => ({
  x: lerp(a.x, b.x, p),
  y: lerp(a.y, b.y, p),
  w: lerp(a.w, b.w, p),
  h: lerp(a.h, b.h, p),
});
/** Interpolation logarithmique pour les zooms (perçue comme régulière). */
export const lerpScale = (a: number, b: number, p: number) => Math.exp(lerp(Math.log(a), Math.log(b), p));
export const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

export const rectStyle = (r: Rect): React.CSSProperties => ({
  position: "absolute",
  left: r.x,
  top: r.y,
  width: r.w,
  height: r.h,
});

/** Générateur pseudo-aléatoire déterministe. */
export const rng = (seed: number) => {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
};
