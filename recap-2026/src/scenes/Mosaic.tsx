import React from "react";
import { AbsoluteFill } from "remotion";
import { COLORS, SCENE_PHOTOS, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { Photo } from "../components/Photo";
import { clamp01, easeInOut, lerp, POP, prog, rng, spr } from "../lib/anim";
import { titleGeometry } from "./Title";

export const Mosaic: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const { cols, rows, gap } = L.mosaic;
  const N = cols * rows;
  const tw = (L.W - (cols + 1) * gap) / cols;
  const th = (L.H - (rows + 1) * gap) / rows;
  const tg = titleGeometry(L);
  const r = rng(7);
  const order = Array.from({ length: N }, (_, i) => ({ i, k: r() })).sort((a, b) => a.k - b.k).map((o) => o.i);
  const rank: number[] = [];
  order.forEach((idx, n) => (rank[idx] = n));
  const m0 = TIMELINE.mosaic;
  const c0 = TIMELINE.contract;
  const maxD = Math.hypot(L.W, L.H) / 2;

  return (
    <AbsoluteFill>
      {order.map((i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const gx = gap + col * (tw + gap) + tw / 2;
        const gy = gap + row * (th + gap) + th / 2;
        const rr = rng(100 + i);
        const sx = L.W * (0.12 + 0.76 * rr());
        const sy = L.H * (0.12 + 0.76 * rr());
        const srot = (rr() - 0.5) * 28;
        const appear = m0 + 0.35 + rank[i] * (0.6 / N);
        const a = spr(t, appear, fps, POP);
        if (a <= 0) return null;
        const arrange = spr(t, m0 + 1.0 + rank[i] * 0.01, fps, { damping: 22, stiffness: 120 });
        const dist = Math.hypot(gx - tg.dot.x, gy - tg.dot.y) / maxD;
        const delay = (1 - dist) * 0.3;
        const e = prog(t, c0 + delay, c0 + delay + 1.0, easeInOut);

        let cx = lerp(sx, gx, arrange);
        let cy = lerp(sy, gy, arrange);
        let w = lerp(tw * 0.92, tw, arrange);
        let h = lerp(th * 0.92, th, arrange);
        cx = lerp(cx, tg.dot.x, e);
        cy = lerp(cy, tg.dot.y, e);
        w = lerp(w, tg.dotD, e);
        h = lerp(h, tg.dotD, e);
        const radius = lerp(18, Math.min(w, h) / 2, Math.pow(e, 0.6));
        const rot = lerp(srot, 0, arrange);
        const red = clamp01((e - 0.3) / 0.5);
        const photo = SCENE_PHOTOS.mosaic[i % SCENE_PHOTOS.mosaic.length];
        return (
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
              transform: `rotate(${rot}deg) scale(${a})`,
              boxShadow: arrange < 1 ? `0 12px 30px rgba(0,0,0,${0.16 * (1 - arrange)})` : undefined,
            }}
          >
            <Photo id={photo} style={{ width: "100%", height: "100%" }} />
            {red > 0 && <div style={{ position: "absolute", inset: 0, background: COLORS.red, opacity: red }} />}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
