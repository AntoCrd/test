import React from "react";
import { AbsoluteFill } from "remotion";
import { SCENE_PHOTOS, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { Photo } from "../components/Photo";
import { easeInOut, lerp, POP, prog, rng, spr } from "../lib/anim";

/** Les photos tombent une à une puis se rangent en mosaïque plein écran, qui dérive lentement. */
export const Mosaic: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const { cols, rows, gap } = L.mosaic;
  const N = cols * rows;
  const tw = (L.W - (cols + 1) * gap) / cols;
  const th = (L.H - (rows + 1) * gap) / rows;
  const r = rng(7);
  const order = Array.from({ length: N }, (_, i) => ({ i, k: r() })).sort((a, b) => a.k - b.k).map((o) => o.i);
  const rank: number[] = [];
  order.forEach((idx, n) => (rank[idx] = n));
  const m0 = TIMELINE.mosaic;

  // dérive lente + assombrissement pendant les textes de fin
  const drift = prog(t, m0 + 1.2, TIMELINE.outro + 1, (n) => n);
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
        const rr = rng(100 + i);
        const sx = L.W * (0.15 + 0.7 * rr());
        const sy = L.H * (0.15 + 0.7 * rr());
        const srot = (rr() - 0.5) * 24;
        const a = spr(t, m0 + 0.3 + rank[i] * (0.75 / N), fps, POP);
        if (a <= 0) return null;
        const arrange = spr(t, m0 + 1.1 + rank[i] * 0.012, fps, { damping: 24, stiffness: 110 });
        const cx = lerp(sx, gx, arrange);
        const cy = lerp(sy, gy, arrange);
        const w = lerp(tw * 0.9, tw, arrange);
        const h = lerp(th * 0.9, th, arrange);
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
              transform: `rotate(${lerp(srot, 0, arrange)}deg) scale(${a})`,
              boxShadow: "0 20px 50px rgba(0,0,0,0.55)",
            }}
          >
            <Photo id={SCENE_PHOTOS.mosaic[i % SCENE_PHOTOS.mosaic.length]} style={{ width: "100%", height: "100%" }} />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
