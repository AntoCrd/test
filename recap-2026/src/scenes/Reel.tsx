import React from "react";
import { AbsoluteFill, Easing } from "remotion";
import { COLORS, FILM, PhotoId, SEQUENCE, STYLE, TIMELINE, Transition } from "../config";
import type { Layout } from "../layout";
import { PhotoContent } from "../components/Photo";
import { clamp01, easeInOut, easeOut, lerp, prog, spr } from "../lib/anim";
import { indexAt, SEQ_CUTS, SEQ_TRANSITIONS, shotEnd } from "../lib/timeline";
import { calGeometry } from "./Calendar";

const smooth = Easing.bezier(0.45, 0, 0.15, 1);

/** Un plan : lente poussée caméra et petite dérive, qui alterne d'un plan à l'autre. */
const Shot: React.FC<{ id: PhotoId; k: number; t: number }> = ({ id, k, t }) => {
  const s = SEQ_CUTS[k];
  const e = shotEnd(k);
  const u = clamp01((t - s) / Math.max(0.01, e - s));
  const dir = k % 2 ? -1 : 1;
  const fast = e - s < 0.38;
  return (
    <AbsoluteFill style={{ transform: `scale(${(fast ? 1.06 : 1.02) + (fast ? 0.03 : 0.07) * u}) translateX(${dir * (u - 0.5) * 1.6}%)` }}>
      <PhotoContent id={id} large from={s} />
    </AbsoluteFill>
  );
};

/** Secousse de caméra qui s'amortit (sur les coupes sèches et les impacts). */
export const shake = (dt: number, seed: number, amp = 14) => {
  if (dt < 0 || dt > 0.35) return { x: 0, y: 0, r: 0 };
  const d = Math.exp(-dt * 11) * amp;
  return {
    x: Math.sin(dt * 70 + seed * 1.7) * d,
    y: Math.cos(dt * 83 + seed * 2.3) * d * 0.8,
    r: Math.sin(dt * 61 + seed) * d * 0.04,
  };
};

const durationOf = (tr: Transition, shot: number) => {
  switch (tr) {
    case "whip":
    case "whipV":
      return 0.14;
    case "zoom":
      return STYLE === "punchy" || STYLE === "montee" ? Math.min(0.22, shot * 0.4) : Math.min(0.55, shot * 0.5);
    case "cut":
      return 0;
    case "flash":
      return Math.min(0.4, shot * 0.45);
    case "push":
      return Math.min(0.42, shot * 0.55);
    case "strips":
      return Math.min(0.32, shot * 0.6);
    default:
      return Math.min(0.55, shot * 0.5);
  }
};

/** Les photos qui s'enchaînent, chacune avec sa transition d'entrée. */
export const Reel: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const { W, H } = L;
  const k = Math.max(0, indexAt(SEQ_CUTS, t));
  const s = SEQ_CUTS[k];
  const tr = k === 0 ? "iris" : SEQ_TRANSITIONS[k];
  const td = k === 0 ? 0.8 : durationOf(SEQ_TRANSITIONS[k], shotEnd(k) - s);
  const raw = td > 0 ? clamp01((t - s) / td) : 1;
  const cur = <Shot id={SEQUENCE[k]} k={k} t={t} />;
  const prev = k > 0 ? <Shot id={SEQUENCE[k - 1]} k={k - 1} t={t} /> : null;
  const both = (prevStyle: React.CSSProperties, curStyle: React.CSSProperties) => (
    <>
      {prev && <AbsoluteFill style={prevStyle}>{prev}</AbsoluteFill>}
      <AbsoluteFill style={curStyle}>{cur}</AbsoluteFill>
    </>
  );
  const blur = (px: number) => (px > 0.4 ? `blur(${px}px)` : undefined);

  let body: React.ReactNode;
  if (raw >= 1 || tr === "cut") {
    const punch = tr === "cut" ? 1.1 - 0.1 * spr(t, s, fps, { damping: 30, stiffness: 180 }) : 1;
    const sh = tr === "cut" && FILM.effects ? shake(t - s, k) : { x: 0, y: 0, r: 0 };
    body = <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px) rotate(${sh.r}deg) scale(${punch})` }}>{cur}</AbsoluteFill>;
  } else if (tr === "iris") {
    // le rond du 31 décembre s'ouvre sur la première photo
    const g = calGeometry(L);
    const r0 = (g.ringD * L.calendar.zoom) / 2;
    const p = smooth(raw);
    const R = lerp(r0, Math.hypot(W, H) / 2 + 10, p);
    const white = 1 - prog(t, s + 0.05, s + 0.5, easeInOut);
    body = (
      <AbsoluteFill style={{ clipPath: `circle(${R}px at 50% 50%)` }}>
        <AbsoluteFill style={{ transform: `scale(${lerp(1.35, 1, p)})` }}>{cur}</AbsoluteFill>
        <AbsoluteFill style={{ background: COLORS.today, opacity: white }} />
      </AbsoluteFill>
    );
  } else if (tr === "zoom") {
    // on traverse l'image : l'ancienne grossit et s'efface, la nouvelle se pose
    const p = easeInOut(raw);
    body = (
      <>
        <AbsoluteFill style={{ transform: `scale(${lerp(0.82, 1, p)})`, filter: blur(16 * (1 - p)) }}>{cur}</AbsoluteFill>
        {prev && <AbsoluteFill style={{ transform: `scale(${1 + 0.9 * p})`, filter: blur(22 * p), opacity: 1 - p }}>{prev}</AbsoluteFill>}
      </>
    );
  } else if (tr === "push") {
    // la caméra glisse : les deux images avancent ensemble (gauche, haut, droite, bas à tour de rôle)
    const p = Easing.bezier(0.7, 0, 0.25, 1)(raw);
    const v = Math.sin(Math.PI * raw);
    const dirs = [
      [-1, 0],
      [0, -1],
      [1, 0],
      [0, 1],
    ];
    const [dx, dy] = dirs[k % 4];
    const mv = (q: number) => `translate(${dx * q * W}px, ${dy * q * H}px)`;
    body = both(
      { transform: mv(p), filter: blur(v * 10) },
      { transform: mv(p - 1), filter: blur(v * 10) },
    );
  } else if (tr === "flash") {
    // surexposition chaude : l'image brûle, on passe à la suivante dans la lumière
    const p = raw;
    const peak = Math.sin(Math.PI * p);
    const show = p < 0.5 ? prev : cur;
    body = (
      <>
        <AbsoluteFill style={{ filter: `brightness(${1 + 1.6 * peak}) saturate(${1 - 0.4 * peak})`, transform: `scale(${p < 0.5 ? 1 + 0.06 * p : 1.03 - 0.03 * p})` }}>{show}</AbsoluteFill>
        <AbsoluteFill style={{ background: "radial-gradient(ellipse at 30% 40%, rgba(255,214,160,0.95), rgba(255,140,60,0.55) 45%, rgba(255,90,40,0) 75%)", mixBlendMode: "screen", opacity: peak }} />
      </>
    );
  } else if (tr === "mask") {
    // la nouvelle s'ouvre depuis le centre, en rectangle arrondi
    const p = smooth(raw);
    const ix = lerp(0.36, 0, p);
    const iy = lerp(0.4, 0, p);
    body = both(
      { transform: `scale(${1 - 0.06 * p})`, filter: `brightness(${1 - 0.5 * p})` },
      {
        clipPath: `inset(${iy * 100}% ${ix * 100}% ${iy * 100}% ${ix * 100}% round ${lerp(Math.min(W, H) * 0.06, 0, p)}px)`,
        transform: `scale(${lerp(1.2, 1, p)})`,
      },
    );
  } else if (tr === "slide") {
    // la nouvelle monte par-dessus, l'ancienne recule en parallaxe
    const p = smooth(raw);
    body = both(
      { transform: `translateY(${-p * H * 0.3}px) scale(${1 - 0.05 * p})`, filter: `brightness(${1 - 0.55 * p})` },
      { transform: `translateY(${(1 - p) * H}px)`, boxShadow: "0 -30px 80px rgba(0,0,0,0.5)" },
    );
  } else if (tr === "blur") {
    const p = easeInOut(raw);
    body = (
      <>
        {prev && <AbsoluteFill style={{ filter: blur(28 * p), transform: `scale(${1 + 0.04 * p})` }}>{prev}</AbsoluteFill>}
        <AbsoluteFill style={{ opacity: p, filter: blur(28 * (1 - p)), transform: `scale(${1.04 - 0.04 * p})` }}>{cur}</AbsoluteFill>
      </>
    );
  } else if (tr === "whip" || tr === "whipV") {
    const p = easeOut(raw);
    const dir = k % 2 ? -1 : 1;
    const axis = tr === "whip" ? "X" : "Y";
    const len = tr === "whip" ? W : H;
    body = both(
      { transform: `translate${axis}(${-p * len * 0.5 * dir}px)`, filter: blur(p * 34) },
      { transform: `translate${axis}(${(1 - p) * len * dir}px)`, filter: blur((1 - p) * 34) },
    );
  } else {
    // strips : la nouvelle tombe en 5 bandes, l'une après l'autre
    const N = 5;
    const w = W / N;
    body = (
      <>
        {prev && <AbsoluteFill style={{ filter: `brightness(${1 - 0.4 * raw})` }}>{prev}</AbsoluteFill>}
        {Array.from({ length: N }, (_, i) => {
          const p = Easing.bezier(0.3, 0, 0.1, 1)(clamp01(raw * 1.6 - i * 0.15));
          return (
            <AbsoluteFill
              key={i}
              style={{ clipPath: `inset(0px ${W - (i + 1) * w - 0.5}px 0px ${i * w - 0.5}px)`, transform: `translateY(${-(1 - p) * H}px)` }}
            >
              {cur}
            </AbsoluteFill>
          );
        })}
      </>
    );
  }

  return <AbsoluteFill style={{ overflow: "hidden" }}>{body}</AbsoluteFill>;
};

export const reelVisible = (t: number) => t >= TIMELINE.open && t < TIMELINE.wall + 0.3;
