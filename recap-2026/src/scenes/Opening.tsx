import React from "react";
import { AbsoluteFill, Easing } from "remotion";
import { COLORS, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { CalendarSheet, calGeometry } from "../components/CalendarSheet";
import { easeInOut, lerp, lerpScale, POP, prog, spr } from "../lib/anim";

const scrollEase = Easing.bezier(0.62, 0, 0.12, 1);
const SCROLL_START = 0.35;
const SCROLL_END = 2.55;

const scrollAt = (L: Layout, t: number) => calGeometry(L).scrollEnd * prog(t, SCROLL_START, SCROLL_END, scrollEase);

/** Ouverture : le calendrier défile de janvier au 31 décembre, puis zoom sur le 31. */
export const Opening: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const c = L.calendar;
  const g = calGeometry(L);
  // flou de mouvement vertical proportionnel à la vitesse de défilement
  const perFrame = Math.abs(scrollAt(L, t + 0.5 / fps) - scrollAt(L, t - 0.5 / fps));
  const p31 = g.dayCenter(11, 31);
  const z = prog(t, SCROLL_END + 0.1, TIMELINE.open - 0.02, easeInOut);
  const cam = { s: lerpScale(1, c.zoom, z), px: lerp(L.W / 2, p31.x, z), py: lerp(L.H / 2, p31.y - g.scrollEnd, z) };
  return (
    <AbsoluteFill style={{ background: COLORS.background }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transformOrigin: "0 0",
          transform: `translate(${L.W / 2}px, ${L.H / 2}px) scale(${cam.s}) translate(${-cam.px}px, ${-cam.py}px)`,
        }}
      >
        <CalendarSheet L={L} S={scrollAt(L, t)} blur={Math.min(c.numberSize * 0.2, perFrame * 0.1)} today={{ m: 11, d: 31, p: spr(t, SCROLL_END - 0.05, fps, POP) }} />
      </div>
    </AbsoluteFill>
  );
};
