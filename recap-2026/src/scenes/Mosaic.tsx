import React from "react";
import { AbsoluteFill } from "remotion";
import { SCENE_PHOTOS, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { Photo } from "../components/Photo";
import { clamp01, easeInOut, lerp, prog, spr } from "../lib/anim";

/** Mur de toutes les photos, qui apparaît en vague puis dérive lentement. */
export const Mosaic: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const { cols, rows, gap } = L.mosaic;
  const N = cols * rows;
  const tw = (L.W - (cols + 1) * gap) / cols;
  const th = (L.H - (rows + 1) * gap) / rows;
  const order = Array.from({ length: N }, (_, i) => i);
  const m0 = TIMELINE.mosaic;

  // dérive lente + assombrissement pendant les textes de fin
  const drift = prog(t, m0, TIMELINE.outro + 1, (n) => n);
  const zoom = lerp(1, 1.08, easeInOut(drift));
  const dim = prog(t, TIMELINE.ending - 0.1, TIMELINE.ending + 0.7, easeInOut);
  const out = prog(t, TIMELINE.outro, TIMELINE.outro + 0.8, easeInOut);

  return (
    <AbsoluteFill
      style={{
        transform: `scale(${zoom * (1 - 0.04 * dim)})`,
        filter: dim > 0 ? `brightness(${1 - 0.76 * dim}) blur(${dim * 8}px)` : undefined,
        opacity: 1 - out,
      }}
    >
      {order.map((i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const gx = gap + col * (tw + gap) + tw / 2;
        const gy = gap + row * (th + gap) + th / 2;
        // apparition en vague diagonale : légère montée, zoom et flou qui se dissipe
        const a = spr(t, m0 + 0.15 + (col + row) * 0.055, fps, { damping: 22, stiffness: 120 });
        if (a <= 0) return null;
        const w = tw;
        const h = th;
        const cx = gx;
        const cy = gy + (1 - a) * 40;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: cx - w / 2,
              top: cy - h / 2,
              width: w,
              height: h,
              borderRadius: 16,
              overflow: "hidden",
              opacity: clamp01(a * 1.4),
              transform: `scale(${lerp(0.86, 1, a)})`,
              filter: a < 0.98 ? `blur(${(1 - clamp01(a)) * 12}px)` : undefined,
            }}
          >
            <Photo id={SCENE_PHOTOS.mosaic[i % SCENE_PHOTOS.mosaic.length]} style={{ width: "100%", height: "100%" }} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
