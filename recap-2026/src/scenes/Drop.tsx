import React from "react";
import { AbsoluteFill } from "remotion";
import { DROP_PHOTOS, FILM, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { PhotoContent } from "../components/Photo";
import { clamp01, easeOut, prog, spr } from "../lib/anim";
import { shake } from "./Reel";

/** Instants des coupes du drop : la première photo tient 2 temps (l'impact), puis une par temps. */
export const dropCuts = (): number[] => {
  const T = TIMELINE;
  const beat = 0.5;
  const cuts = [T.wall];
  let c = T.wall + 2 * beat;
  while (cuts.length < DROP_PHOTOS.length && c < T.final - 0.2) {
    cuts.push(c);
    c += beat;
  }
  return cuts;
};
const CUTS = dropCuts();

/** Le drop : flash blanc sur l'impact, puis les meilleures photos, chacune avec un zoom qui claque. */
export const Drop: React.FC<{ L: Layout; t: number; fps: number }> = ({ t, fps }) => {
  const T = TIMELINE;
  let k = 0;
  while (k + 1 < CUTS.length && t >= CUTS[k + 1]) k++;
  const s = CUTS[k];
  const end = k + 1 < CUTS.length ? CUTS[k + 1] : T.final + 0.45;
  const u = clamp01((t - s) / (end - s));
  // zoom qui claque à l'entrée, puis lente poussée
  const punch = 1 - spr(t, s, fps, { damping: 22, stiffness: 220 });
  const scale = 1.03 + 0.16 * punch + 0.05 * u;
  // petit sursaut de lumière sur chaque coupe, gros flash blanc sur l'impact
  const expo = 1 + (FILM.effects ? 0.45 : 0.15) * (1 - prog(t, s, s + 0.16, easeOut));
  const flash = 1 - prog(t, T.wall, T.wall + 0.45, easeOut);
  const dir = k % 2 ? -1 : 1;
  const sh = FILM.effects ? shake(t - s, k + 3, k === 0 ? 26 : 12) : { x: 0, y: 0, r: 0 };
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ transform: `translate(${sh.x}px, ${sh.y}px) rotate(${sh.r}deg) scale(${scale}) translateX(${dir * (u - 0.5) * 1.2}%)`, filter: `brightness(${expo.toFixed(3)})` }}>
        <PhotoContent id={DROP_PHOTOS[k]} large from={s} />
      </AbsoluteFill>
      {flash > 0 && <AbsoluteFill style={{ background: FILM.effects ? "radial-gradient(ellipse at 50% 45%, #FFF6E8, #FFD9A8 55%, #FF9E5E)" : "#FFFFFF", opacity: flash }} />}
      {/* éclat de lumière chaude qui traverse l'image à chaque coupe */}
      {k > 0 && FILM.effects && (
        <AbsoluteFill
          style={{
            background: `linear-gradient(${100 + k * 40}deg, rgba(255,150,70,0) 30%, rgba(255,190,120,0.55) 50%, rgba(255,150,70,0) 70%)`,
            mixBlendMode: "screen",
            opacity: 1 - prog(t, s, s + 0.3, easeOut),
            transform: `translateX(${(prog(t, s, s + 0.3, easeOut) - 0.5) * 60}%)`,
          }}
        />
      )}
    </AbsoluteFill>
  );
};
