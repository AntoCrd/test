import React from "react";
import { AbsoluteFill } from "remotion";
import { CARDS, COLORS, MONTAGE, PhotoId } from "../config";
import type { Layout } from "../layout";
import { PhotoContent } from "../components/Photo";
import { clamp01, easeOut, prog, spr } from "../lib/anim";
import { indexAt, MONTAGE_CUTS } from "../lib/timeline";

/** Montage rapide : coupes en "whip" horizontal sur le beat, avec un mot en gros par série. */
export const Montage: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const k = Math.max(0, indexAt(MONTAGE_CUTS, t));
  const cut = MONTAGE_CUTS[k];
  const w = prog(t, cut, cut + 0.12, easeOut);
  const dir = k % 2 ? -1 : 1;
  const prev: PhotoId = k > 0 ? MONTAGE.photos[k - 1] : CARDS[CARDS.length - 1].photo;
  const punch = (j: number) => 1.16 - 0.16 * spr(t, MONTAGE_CUTS[j], fps, { damping: 30, stiffness: 160 });

  const layer = (id: PhotoId, x: number, blur: number, s: number) => (
    <AbsoluteFill style={{ transform: `translateX(${x}px) scale(${s})`, filter: blur > 0.5 ? `blur(${blur}px)` : undefined }}>
      <PhotoContent id={id} large />
    </AbsoluteFill>
  );

  // mot en cours
  let wi = -1;
  MONTAGE.words.forEach((wd, i) => {
    if (wd.from <= k) wi = i;
  });
  const vertical = L.H > L.W;
  let words: React.ReactNode = null;
  if (wi >= 0) {
    const wd = MONTAGE.words[wi];
    const text = wd.text.toUpperCase();
    const lines = vertical ? text.split(" ") : [text];
    const longest = Math.max(...lines.map((l) => l.length));
    const size = Math.min(vertical ? 210 : L.montageWord, (L.W * 0.88) / (longest * 0.68));
    const t0 = MONTAGE_CUTS[Math.min(wd.from, MONTAGE_CUTS.length - 1)];
    const kick = 1 + 0.05 * (1 - spr(t, cut, fps, { damping: 26, stiffness: 260 }));
    words = (
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", transform: `scale(${kick})` }}>
        <div style={{ textAlign: "center" }}>
          {lines.map((line, i) => {
            const p = spr(t, t0 + i * 0.05, fps, { damping: 22, stiffness: 200 });
            return (
              <div key={i} style={{ overflow: "hidden", height: size * 0.95 }}>
                <div
                  style={{
                    fontSize: size,
                    lineHeight: `${size * 0.95}px`,
                    fontWeight: 800,
                    letterSpacing: "-0.04em",
                    color: COLORS.text,
                    transform: `translateY(${(1 - clamp01(p)) * size}px)`,
                  }}
                >
                  {line}
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ background: COLORS.background, overflow: "hidden" }}>
      {w < 1 && layer(prev, -w * L.W * 0.5 * dir, w * 30, k > 0 ? punch(k - 1) : 1)}
      {layer(MONTAGE.photos[k], (1 - w) * L.W * dir, (1 - w) * 30, punch(k))}
      <AbsoluteFill style={{ background: "rgba(0,0,0,0.3)" }} />
      {words}
    </AbsoluteFill>
  );
};
