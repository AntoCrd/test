import React from "react";
import { AbsoluteFill, Easing } from "remotion";
import { COLORS, PhotoId, SEQUENCE, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { photoUrl } from "../components/Photo";
import { easeInOut, lerpScale, prog, spr } from "../lib/anim";

const ALL: PhotoId[] = SEQUENCE.filter((p, i) => SEQUENCE.indexOf(p) === i);

/** Mur de toutes les photos, incliné en 3D, colonnes qui défilent. */
export const Grid: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const T = TIMELINE;
  const { tile, gap } = L.grid;
  const step = tile + gap;
  const span = Math.hypot(L.W, L.H) * 1.5;
  const cols = Math.ceil(span / step) + 1;
  const rows = Math.ceil(span / step) + 2;
  const el = t - T.wall;

  const pull = spr(t, T.wall, fps, { damping: 200, stiffness: 45 });
  const scale = lerpScale(3.2, 1, pull) * (1 + 0.6 * prog(t, T.final - 0.3, T.final + 0.4, Easing.bezier(0.6, 0, 0.9, 0.4)));
  const fadeIn = prog(t, T.wall, T.wall + 0.22);
  const fadeOut = prog(t, T.final - 0.1, T.final + 0.4, easeInOut);
  const dim = 0.15 * prog(t, T.wall + 0.5, T.wall + 0.9);

  const tiles: React.ReactNode[] = [];
  for (let c = 0; c < cols; c++) {
    const speed = (c % 2 ? 1 : -1) * (70 + (c % 3) * 25);
    const off = el * speed;
    const shift = Math.floor(off / step);
    const frac = off - shift * step;
    for (let r = -1; r < rows; r++) {
      const idx = (((c * 7 + r - shift) % ALL.length) + ALL.length) % ALL.length;
      tiles.push(
        <div
          key={`${c}-${r}`}
          style={{
            position: "absolute",
            left: c * step,
            top: r * step + frac,
            width: tile,
            height: tile,
            borderRadius: tile * 0.08,
            backgroundImage: `url(${photoUrl(ALL[idx])})`,
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />,
      );
    }
  }

  const gw = cols * step;
  const gh = rows * step;
  return (
    <AbsoluteFill style={{ opacity: fadeIn * (1 - fadeOut), background: COLORS.background, overflow: "hidden" }}>
      <AbsoluteFill style={{ perspective: 2200 }}>
        <div
          style={{
            position: "absolute",
            left: L.W / 2 - gw / 2,
            top: L.H / 2 - gh / 2,
            width: gw,
            height: gh,
            transform: `scale(${scale}) rotateX(26deg) rotateZ(-14deg)`,
          }}
        >
          {tiles}
        </div>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: `rgba(0,0,0,${dim})` }} />
    </AbsoluteFill>
  );
};
