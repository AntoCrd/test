import React from "react";
import { AbsoluteFill } from "remotion";
import { COLORS, MONTAGE, TEXTS, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { Glyph, TypeLine } from "../components/TypeLine";
import { clamp01, easeInOut, prog, spr } from "../lib/anim";
import { Kicker } from "./Intro";

/** Retour du "2026" rempli de photos ; le dernier chiffre roule en "2027". */
export const Finale: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const T = TIMELINE;
  const from = TEXTS.title.split("");
  const to = TEXTS.next.split("");
  const n = Math.max(from.length, to.length);

  // les chiffres qui changent roulent un par un, en partant de la droite
  const changed = from.map((ch, i) => ch !== to[i]);
  const order = from.map((_, i) => i).filter((i) => changed[i]).reverse();
  const rollP = (i: number) => spr(t, T.roll + order.indexOf(i) * 0.08, fps, { damping: 15, stiffness: 140 });

  const outP = (i: number) => prog(t, T.outro + i * 0.05, T.outro + 0.4 + i * 0.05, easeInOut);
  const glyphs: Glyph[] = [];
  from.forEach((ch, i) => {
    const rise = 1 - spr(t, T.finale + 0.25 + i * 0.07, fps, { damping: 20, stiffness: 170 });
    const out = -outP(i);
    if (!changed[i]) {
      glyphs.push({ ch, slot: i, y: rise + out });
    } else {
      const p = rollP(i);
      glyphs.push({ ch, slot: i, y: rise - 0.95 * p + out });
      glyphs.push({ ch: to[i], slot: i, y: rise + 0.95 * (1 - p) + out });
    }
  });

  const cycle = MONTAGE.photos;
  const tt = Math.max(0, t - T.finale);
  const i = t < T.roll ? Math.floor(tt / 0.17) : Math.floor((T.roll - T.finale) / 0.17) + Math.floor((t - T.roll) / 0.5);
  const photo = cycle[(i + 3) % cycle.length];

  const kIn = spr(t, T.roll + 0.3, fps, { damping: 200, stiffness: 120 });
  const hIn = spr(t, T.roll + 0.65, fps, { damping: 200, stiffness: 120 });
  const fade = prog(t, T.outro, T.outro + 0.45);
  const ky = L.type.cy - L.type.size * 0.5 - L.type.kickerSize * 1.6;

  return (
    <AbsoluteFill>
      <TypeLine L={L} uid="finale" glyphs={glyphs} slots={n} photo={photo} />
      <Kicker text={TEXTS.endKicker} y={ky} size={L.type.kickerSize} p={kIn} out={fade} W={L.W} />
      <div
        style={{
          position: "absolute",
          left: 0,
          width: L.W,
          top: L.handleY - L.type.kickerSize / 2,
          textAlign: "center",
          fontSize: L.type.kickerSize * 1.1,
          lineHeight: 1,
          fontWeight: 600,
          letterSpacing: "0.02em",
          color: COLORS.text,
          opacity: clamp01(hIn) * (1 - fade) * 0.8,
          transform: `translateY(${(1 - clamp01(hIn)) * 20}px)`,
        }}
      >
        {TEXTS.handle}
      </div>
    </AbsoluteFill>
  );
};
