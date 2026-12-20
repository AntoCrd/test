import React from "react";
import { AbsoluteFill } from "remotion";
import { COLORS, POST, SCENE_PHOTOS, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { Highlight } from "../components/Highlight";
import { Bubble, Heart, Repeat, Share, Verified } from "../components/Icons";
import { Photo } from "../components/Photo";
import { clamp01, easeInOut, lerp, lerpScale, POP, prog, rectStyle, SOFT, spr } from "../lib/anim";
import { titleGeometry } from "./Title";

/** Échelle à laquelle l'image du post remplit tout l'écran. */
const coverScale = (L: Layout) => Math.max(L.W / L.post.media.w, L.H / L.post.media.h);

/** Caméra : point du "monde" (coordonnées du post à l'échelle 1) placé au centre de l'écran, et zoom. */
const camera = (L: Layout, t: number, fps: number) => {
  const m = L.post.media;
  const sC = coverScale(L);
  const mc = { x: m.x + m.w / 2, y: m.y + m.h / 2 };
  const sc = { x: L.W / 2, y: L.H / 2 };
  const out = spr(t, TIMELINE.post, fps, { damping: 30, stiffness: 55 });
  let s = lerpScale(sC, 1, out);
  // centre interpolé en "espace écran" pour que le dézoom reste stable
  const w = (1 / s - 1 / sC) / (1 - 1 / sC);
  let px = lerp(mc.x, sc.x, w);
  let py = lerp(mc.y, sc.y, w);

  const zin = prog(t, TIMELINE.outro + 0.2, TIMELINE.outro + 1.55, easeInOut);
  if (zin > 0) {
    const target = { x: m.x + m.w * L.art.outroPoint.x, y: m.y + m.h * L.art.outroPoint.y };
    const sEnd = 18;
    s = lerpScale(1, sEnd, zin);
    const w2 = (1 - 1 / s) / (1 - 1 / sEnd);
    px = lerp(sc.x, target.x, w2);
    py = lerp(sc.y, target.y, w2);
  }
  return { s, px, py };
};

/** Contenu de l'image du post : fond noir, bande orange, rond photo. */
const Art: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const m = L.post.media;
  const sC = coverScale(L);
  const b0 = TIMELINE.band;
  const T = m.w * L.art.bandRatio;
  const len = Math.hypot(m.w, m.h) * 2.4;
  const vis = L.W / (2 * sC) + 20;
  const sweep = prog(t, b0 + 0.3, b0 + 1.05, easeInOut);
  const lead = lerp(-vis, len / 2, sweep);
  const angle = 90 * spr(t, b0 + 1.6, fps, { damping: 22, stiffness: 70 });

  // point rouge -> rond photo
  const tg = titleGeometry(L);
  const startC = { x: (tg.dot.x - L.W / 2) / sC, y: (tg.dot.y - L.H / 2) / sC };
  const move = spr(t, b0, fps, SOFT);
  const grow = spr(t, b0 + 0.85, fps, POP);
  const d = lerp(tg.dotD / sC, m.w * L.art.circleRatio, grow);
  const cx = lerp(startC.x, 0, move);
  const cy = lerp(startC.y, 0, move);
  const photoIn = prog(t, b0 + 0.9, b0 + 1.35);

  return (
    <div style={{ position: "absolute", inset: 0, background: COLORS.black, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: m.w / 2, top: m.h / 2, width: 0, height: 0, transform: `rotate(${angle}deg)` }}>
        {sweep > 0 && <div style={{ position: "absolute", left: -len / 2, width: lead + len / 2, top: -T / 2, height: T, background: COLORS.orange }} />}
      </div>
      <div
        style={{
          position: "absolute",
          left: m.w / 2 + cx - d / 2,
          top: m.h / 2 + cy - d / 2,
          width: d,
          height: d,
          borderRadius: "50%",
          overflow: "hidden",
          background: COLORS.red,
          boxShadow: `0 0 0 ${Math.max(4, d * 0.02)}px ${COLORS.black}`,
        }}
      >
        {photoIn > 0 && <Photo id={SCENE_PHOTOS.circle} large style={{ width: "100%", height: "100%", opacity: photoIn }} />}
      </div>
    </div>
  );
};

export const PostWorld: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const P = L.post;
  const cam = camera(L, t, fps);
  const p0 = TIMELINE.post;
  const ui = (delay: number) => {
    const p = spr(t, p0 + delay, fps, SOFT);
    return { opacity: clamp01(p * 1.2), transform: `translateY(${(1 - p) * 24}px)`, filter: p < 0.98 ? `blur(${(1 - p) * 12}px)` : undefined };
  };
  const hl = prog(t, p0 + 1.6, p0 + 2.1, easeInOut);
  const like = spr(t, p0 + 2.6, fps, POP);
  const idx = POST.text.lastIndexOf(POST.highlight);
  const before = idx >= 0 ? POST.text.slice(0, idx) : POST.text;
  const after = idx >= 0 ? POST.text.slice(idx + POST.highlight.length) : "";
  const iconSize = P.mode === "stack" ? 56 : 52;
  const orange = prog(t, TIMELINE.outro + 1.25, TIMELINE.outro + 1.55);

  return (
    <AbsoluteFill style={{ background: COLORS.background }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: L.W,
          height: L.H,
          transformOrigin: "0 0",
          transform: `translate(${L.W / 2}px, ${L.H / 2}px) scale(${cam.s}) translate(${-cam.px}px, ${-cam.py}px)`,
        }}
      >
        <div style={{ ...rectStyle(P.card), background: COLORS.surface, borderRadius: 52, boxShadow: "0 40px 100px rgba(0,0,0,0.12), 0 8px 24px rgba(0,0,0,0.06)" }} />
        {/* en-tête */}
        <div style={{ position: "absolute", left: P.column.x, top: P.column.y, width: P.column.w, display: "flex", alignItems: "center", gap: 26, ...ui(0.45) }}>
          <Photo id={POST.avatar} radius={P.avatar / 2} style={{ width: P.avatar, height: P.avatar, flexShrink: 0 }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: P.nameSize, fontWeight: 700, color: COLORS.text }}>
              {POST.name}
              {POST.verified && <Verified size={P.nameSize * 0.95} color={COLORS.text} />}
            </div>
            <div style={{ fontSize: P.nameSize * 0.78, fontWeight: 500, color: COLORS.secondary }}>
              {POST.handle} · {POST.time}
            </div>
          </div>
        </div>
        {/* texte */}
        <div
          style={{
            position: "absolute",
            left: P.column.x,
            top: P.column.y + P.avatar + (P.mode === "stack" ? 34 : 60),
            width: P.column.w,
            fontSize: P.textSize,
            fontWeight: 750,
            lineHeight: 1.15,
            letterSpacing: -P.textSize * 0.025,
            textWrap: "balance",
            color: COLORS.text,
            ...ui(0.6),
          }}
        >
          {before}
          {idx >= 0 && <Highlight progress={hl}>{POST.highlight}</Highlight>}
          {after}
        </div>
        {/* actions */}
        <div
          style={{
            position: "absolute",
            left: P.column.x,
            top: P.column.y + P.column.h - iconSize,
            width: P.column.w,
            display: "flex",
            alignItems: "center",
            gap: 56,
            ...ui(0.75),
          }}
        >
          <div style={{ transform: `scale(${1 + 0.25 * Math.sin(Math.PI * clamp01(like))})` }}>
            <Heart size={iconSize} color={like > 0.3 ? COLORS.red : COLORS.text} fill={like > 0.3 ? COLORS.red : "none"} />
          </div>
          <Bubble size={iconSize} color={COLORS.text} />
          <Repeat size={iconSize} color={COLORS.text} />
          <div style={{ marginLeft: "auto" }}>
            <Share size={iconSize} color={COLORS.text} />
          </div>
        </div>
        {/* image du post */}
        <div style={{ ...rectStyle(P.media), borderRadius: 30, overflow: "hidden" }}>
          <Art L={L} t={t} fps={fps} />
        </div>
      </div>
      {orange > 0 && <AbsoluteFill style={{ background: COLORS.orange, opacity: orange }} />}
    </AbsoluteFill>
  );
};
