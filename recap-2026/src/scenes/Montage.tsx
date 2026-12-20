import React from "react";
import { AbsoluteFill } from "remotion";
import { CARDS, COLORS, PhotoId } from "../config";
import type { Layout } from "../layout";
import { PhotoContent } from "../components/Photo";
import { clamp01, easeOut, prog, spr } from "../lib/anim";
import { indexAt, MONTAGE_CUTS, MONTAGE_SEQ } from "../lib/timeline";

/** Montage façon bande-annonce : coupes en "whip" sur le beat, cartons noirs avec un mot en gros. */
export const Montage: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const k = Math.max(0, indexAt(MONTAGE_CUTS, t));
  const cut = MONTAGE_CUTS[k];
  const item = MONTAGE_SEQ[k];
  const punch = (j: number) => 1.16 - 0.16 * spr(t, MONTAGE_CUTS[j], fps, { damping: 30, stiffness: 160 });
  const layer = (id: PhotoId, x: number, blur: number, s: number) => (
    <AbsoluteFill style={{ transform: `translateX(${x}px) scale(${s})`, filter: blur > 0.5 ? `blur(${blur}px)` : undefined }}>
      <PhotoContent id={id} large />
    </AbsoluteFill>
  );

  if (item.kind === "title") {
    // carton : noir, le mot monte ligne par ligne puis s'efface juste avant la coupe
    const vertical = L.H > L.W;
    const text = item.text.toUpperCase();
    const lines = vertical ? text.split(" ") : [text];
    const longest = Math.max(...lines.map((l) => l.length));
    const size = Math.min(vertical ? 200 : L.montageWord, (L.W * 0.86) / (longest * 0.68));
    const end = MONTAGE_CUTS[k + 1] ?? cut + 0.6;
    const out = prog(t, end - 0.1, end);
    const track = 0.02 * prog(t, cut, end, (n) => n);
    return (
      <AbsoluteFill style={{ background: COLORS.background, alignItems: "center", justifyContent: "center" }}>
        <div style={{ textAlign: "center", opacity: 1 - out, transform: `scale(${1 + track})` }}>
          {lines.map((line, i) => {
            const p = spr(t, cut + 0.04 + i * 0.06, fps, { damping: 22, stiffness: 210 });
            return (
              <div key={i} style={{ overflow: "hidden", height: size * 1.0, paddingTop: size * 0.05 }}>
                <div
                  style={{
                    fontSize: size,
                    lineHeight: `${size * 0.95}px`,
                    fontWeight: 800,
                    letterSpacing: "-0.04em",
                    color: COLORS.text,
                    transform: `translateY(${(1 - clamp01(p)) * size * 1.05}px)`,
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

  // photo : arrive en glissé rapide si la précédente était une photo, sinon coupe sèche
  const prevItem = k > 0 ? MONTAGE_SEQ[k - 1] : ({ kind: "photo", id: CARDS[CARDS.length - 1].photo } as const);
  const whip = prevItem.kind === "photo";
  const w = whip ? prog(t, cut, cut + 0.12, easeOut) : 1;
  const dir = k % 2 ? -1 : 1;
  return (
    <AbsoluteFill style={{ background: COLORS.background, overflow: "hidden" }}>
      {whip && w < 1 && layer(prevItem.id, -w * L.W * 0.5 * dir, w * 30, k > 0 ? punch(k - 1) : 1)}
      {layer(item.id, (1 - w) * L.W * dir, (1 - w) * 30, punch(k))}
    </AbsoluteFill>
  );
};
