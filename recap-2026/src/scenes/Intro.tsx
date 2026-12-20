import React from "react";
import { AbsoluteFill, Easing } from "remotion";
import { CARDS, COLORS, MONTAGE, TEXTS, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { PhotoContent } from "../components/Photo";
import { slotCenter, TypeLine } from "../components/TypeLine";
import { clamp01, lerp, prog, spr } from "../lib/anim";
import { calGeometry } from "./Calendar";

const diveEase = Easing.bezier(0.7, 0, 0.84, 0);

/** Petit texte espacé, qui apparaît en montant. */
export const Kicker: React.FC<{ text: string; y: number; size: number; p: number; out?: number; W: number }> = ({ text, y, size, p, out = 0, W }) => (
  <div
    style={{
      position: "absolute",
      left: 0,
      width: W,
      top: y - size / 2,
      textAlign: "center",
      fontSize: size,
      lineHeight: 1,
      fontWeight: 600,
      letterSpacing: "0.32em",
      color: COLORS.text,
      opacity: clamp01(p) * (1 - out),
      transform: `translateY(${(1 - clamp01(p)) * size * 0.8 - out * size}px)`,
    }}
  >
    {text}
  </div>
);

/** Le rond du 31 se rétracte, "2026" monte, rempli de photos qui défilent, puis on plonge dedans. */
export const Intro: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const T = TIMELINE;
  const chars = TEXTS.title.split("");
  const n = chars.length;
  const bg = prog(t, T.open, T.open + 0.18);

  const g = calGeometry(L);
  const r0 = (g.ringD * L.calendar.zoom) / 2;
  const shrink = prog(t, T.open, T.open + 0.32, Easing.bezier(0.5, 0, 0.75, 0));

  const dive = prog(t, T.cards - 0.7, T.cards, diveEase);
  const zero = slotCenter(L, n, Math.min(1, n - 1));
  const origin = { x: zero.x - 0.255 * L.type.size, y: zero.y };
  const zoom = Math.exp(lerp(0, Math.log(26), dive));
  const full = prog(t, T.cards - 0.3, T.cards - 0.02);

  // photos qui défilent dans les chiffres, puis la première carte pour la plongée
  const cycle = MONTAGE.photos;
  const i = Math.floor(Math.max(0, t - (T.open + 0.25)) / 0.15);
  const photo = t >= T.cards - 1.05 ? CARDS[0].photo : cycle[i % cycle.length];

  const glyphs = chars.map((ch, s) => ({ ch, slot: s, y: 1 - spr(t, T.open + 0.12 + s * 0.07, fps, { damping: 20, stiffness: 170 }) }));
  const kIn = spr(t, T.open + 0.5, fps, { damping: 200, stiffness: 120 });
  const kOut = prog(t, T.cards - 0.9, T.cards - 0.6);
  const ky = L.type.cy - L.type.size * 0.5 - L.type.kickerSize * 1.6;

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ background: COLORS.background, opacity: bg }} />
      <TypeLine L={L} uid="intro" glyphs={glyphs} slots={n} photo={photo} zoom={zoom} origin={origin} windowed={dive === 0} />
      {shrink < 1 && (
        <div
          style={{
            position: "absolute",
            left: L.W / 2 - r0,
            top: L.H / 2 - r0,
            width: 2 * r0,
            height: 2 * r0,
            borderRadius: "50%",
            background: COLORS.today,
            transform: `scale(${1 - shrink})`,
          }}
        />
      )}
      <Kicker text={TEXTS.kicker} y={ky} size={L.type.kickerSize} p={kIn} out={kOut} W={L.W} />
      {full > 0 && (
        <AbsoluteFill style={{ opacity: full }}>
          <PhotoContent id={CARDS[0].photo} large />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
