import React from "react";
import { AbsoluteFill, Easing } from "remotion";
import { CARDS, COLORS, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { PhotoContent } from "../components/Photo";
import { clamp01, lerp, prog, rng, spr } from "../lib/anim";
import { CARD_CUTS, indexAt } from "../lib/timeline";

const ROT = CARDS.map((_, i) => {
  const r = rng(i + 3);
  r();
  return (r() - 0.5) * 7;
});

/** Taille d'un mot en très gros pour qu'il tienne dans la largeur. */
export const fitSize = (text: string, max: number, width: number) => Math.min(max, width / (Math.max(1, text.length) * 0.66));

/** Les 12 mois : chaque carte arrive d'un coup sec et pousse les autres vers le fond. */
export const Cards: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const T = TIMELINE;
  const C = L.card;
  const k = Math.max(0, indexAt(CARD_CUTS, t));
  const exit = prog(t, T.montage - 0.32, T.montage, Easing.bezier(0.6, 0, 0.9, 0.4));
  const push = (j: number) => spr(t, CARD_CUTS[j], fps, { damping: 200, stiffness: 140 });

  // gros mot derrière : le nouveau monte, l'ancien sort par le haut
  const pw = spr(t, CARD_CUTS[k], fps, { damping: 26, stiffness: 220 });
  const word = (i: number, y: number, o: number) => {
    const text = CARDS[i].label.toUpperCase();
    const size = fitSize(text, C.wordMax, L.W * 0.94);
    return (
      <div
        key={i}
        style={{
          position: "absolute",
          left: 0,
          width: L.W,
          top: C.wordCy - size * 0.5,
          height: size,
          lineHeight: `${size}px`,
          textAlign: "center",
          fontSize: size,
          fontWeight: 800,
          letterSpacing: "-0.045em",
          color: COLORS.text,
          transform: `translateY(${y * size}px)`,
          opacity: o,
        }}
      >
        {text}
      </div>
    );
  };

  const cards: React.ReactNode[] = [];
  for (let i = Math.max(0, k - 4); i <= k; i++) {
    const p = spr(t, CARD_CUTS[i], fps, i === 0 ? { damping: 24, stiffness: 120 } : { damping: 17, stiffness: 150 });
    let depth = 0;
    for (let j = i + 1; j <= k; j++) depth += push(j);
    const dir = i % 2 ? 1 : -1;
    let w = C.w;
    let h = C.h;
    let cx = C.cx;
    let cy = C.cy;
    let rot = lerp(dir * 16, ROT[i], p);
    let radius = C.radius;
    let ty = (1 - p) * L.H * 0.9;
    if (i === 0) {
      // la première carte vient de la photo plein écran de l'intro
      w = lerp(L.W, C.w, p);
      h = lerp(L.H, C.h, p);
      cx = lerp(L.W / 2, C.cx, p);
      cy = lerp(L.H / 2, C.cy, p);
      rot = lerp(0, ROT[0], p);
      radius = lerp(0, C.radius, p);
      ty = 0;
    }
    if (i === k && exit > 0) {
      // la dernière carte grandit jusqu'au plein écran
      w = lerp(w, L.W, exit);
      h = lerp(h, L.H, exit);
      cx = lerp(cx, L.W / 2, exit);
      cy = lerp(cy, L.H / 2, exit);
      rot = lerp(rot, 0, exit);
      radius = lerp(radius, 0, exit);
    }
    const s = 1 - 0.07 * depth;
    cards.push(
      <div
        key={i}
        style={{
          position: "absolute",
          left: cx - w / 2,
          top: cy - h / 2,
          width: w,
          height: h,
          borderRadius: radius,
          overflow: "hidden",
          transform: `translateY(${ty - depth * C.h * 0.045}px) rotate(${rot}deg) scale(${s})`,
          boxShadow: "0 40px 90px rgba(0,0,0,0.55)",
          opacity: (1 - clamp01(depth - 3)) * (i < k ? 1 - exit : 1),
          filter: depth > 0.01 ? `brightness(${1 - 0.16 * Math.min(depth, 4)})` : undefined,
        }}
      >
        <PhotoContent id={CARDS[i].photo} large />
      </div>,
    );
  }

  const label = (i: number, o: number) => (
    <div
      key={`l${i}`}
      style={{
        position: "absolute",
        left: 0,
        width: L.W,
        top: C.labelY - C.labelSize / 2,
        textAlign: "center",
        fontSize: C.labelSize,
        lineHeight: 1,
        fontWeight: 600,
        letterSpacing: "0.24em",
        color: COLORS.text,
        opacity: o * 0.75,
      }}
    >
      {String(i + 1).padStart(2, "0")} / {String(CARDS.length).padStart(2, "0")} · {CARDS[i].place.toUpperCase()}
    </div>
  );

  const wordFade = 1 - exit;
  const intro = prog(t, T.cards + 0.05, T.cards + 0.35);
  return (
    <AbsoluteFill style={{ background: COLORS.background }}>
      <AbsoluteFill style={{ opacity: wordFade * intro }}>
        {k > 0 && pw < 1 && word(k - 1, -0.7 * pw, 1 - pw)}
        {word(k, k === 0 ? 0 : 0.7 * (1 - pw), k === 0 ? 1 : pw)}
      </AbsoluteFill>
      {cards}
      <AbsoluteFill style={{ opacity: wordFade * intro }}>
        {k > 0 && pw < 1 && label(k - 1, 1 - pw)}
        {label(k, k === 0 ? 1 : pw)}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
