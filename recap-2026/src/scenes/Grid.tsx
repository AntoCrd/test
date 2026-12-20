import React from "react";
import { AbsoluteFill, Easing } from "remotion";
import { CARDS, COLORS, MONTAGE, PhotoId, STATS, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { photoUrl } from "../components/Photo";
import { clamp01, easeInOut, easeOut, lerpScale, prog, spr } from "../lib/anim";

const ALL: PhotoId[] = [...CARDS.map((c) => c.photo), ...MONTAGE.photos.filter((p) => !CARDS.some((c) => c.photo === p))];

/** Mur de toutes les photos, incliné en 3D, colonnes qui défilent ; les chiffres de l'année par-dessus. */
export const Grid: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const T = TIMELINE;
  const { tile, gap } = L.grid;
  const step = tile + gap;
  const span = Math.hypot(L.W, L.H) * 1.5;
  const cols = Math.ceil(span / step) + 1;
  const rows = Math.ceil(span / step) + 2;
  const el = t - T.grid;

  const pull = spr(t, T.grid, fps, { damping: 200, stiffness: 45 });
  const scale = lerpScale(3.2, 1, pull) * (1 + 0.6 * prog(t, T.finale - 0.3, T.finale + 0.4, Easing.bezier(0.6, 0, 0.9, 0.4)));
  const fadeIn = prog(t, T.grid, T.grid + 0.22);
  const fadeOut = prog(t, T.finale - 0.1, T.finale + 0.4, easeInOut);
  const dim = 0.55 * prog(t, T.grid + 0.5, T.grid + 0.9);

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

  // chiffres
  const start = T.grid + 0.75;
  const dur = (T.finale - 0.15 - start) / STATS.length;
  const si = Math.floor((t - start) / dur);
  let stat: React.ReactNode = null;
  if (si >= 0 && si < STATS.length) {
    const s0 = start + si * dur;
    const st = STATS[si];
    const pin = spr(t, s0, fps, { damping: 22, stiffness: 190 });
    const pout = prog(t, s0 + dur - 0.16, s0 + dur, Easing.bezier(0.6, 0, 0.9, 0.4));
    const count = (st.value >= 10 ? Math.round(st.value * prog(t, s0, s0 + dur * 0.62, easeOut)) : st.value).toLocaleString("fr-FR");
    const S = L.stat;
    stat = (
      <div
        style={{
          position: "absolute",
          left: 0,
          width: L.W,
          top: S.cy,
          marginTop: -S.size * 0.55,
          textAlign: "center",
          color: COLORS.text,
          opacity: clamp01(pin) * (1 - pout),
          transform: `translateY(${(1 - clamp01(pin)) * 80 - pout * 80}px) scale(${0.92 + 0.08 * clamp01(pin)})`,
        }}
      >
        <div style={{ fontSize: Math.min(S.size, (L.W * 0.9) / (String(st.value.toLocaleString("fr-FR")).length * 0.62)), lineHeight: 1, fontWeight: 800, letterSpacing: "-0.05em", fontVariantNumeric: "tabular-nums" }}>{count}</div>
        <div style={{ fontSize: S.labelSize, fontWeight: 700, letterSpacing: "0.14em", marginTop: S.size * 0.06 }}>{st.label.toUpperCase()}</div>
      </div>
    );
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
      {stat}
    </AbsoluteFill>
  );
};
