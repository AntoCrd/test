import React from "react";
import { Easing, Img, OffthreadVideo, Sequence, spring, staticFile, useVideoConfig } from "remotion";
import { Center, Shot } from "../config";
import { clamp01, easeInOut, lerp } from "../lib/anim";
import { MEDIA } from "../media.generated";
import { Dolly } from "./Dolly";

const glide = Easing.bezier(0.35, 0.3, 0.5, 1); // presque constant, comme un travelling sur rails
const rush = Easing.bezier(0.45, 0, 0.7, 1);

/** Zoom à plat, avancée dans la photo et glissement latéral, selon le mouvement du plan. */
const camera = (shot: Shot, u: number, sec: number, fps: number) => {
  const g = glide(u);
  const depth = shot.depth ?? 1;
  switch (shot.move ?? "in") {
    case "in":
      return { zoom: 1.02 + 0.05 * g, push: 0.17 * g * depth, slide: 0 };
    case "out":
      return { zoom: 1.08 - 0.05 * g, push: 0.17 * (1 - g) * depth, slide: 0 };
    case "left":
      return { zoom: 1.08, push: 0.06 * g * depth, slide: lerp(0.028, -0.028, g) * depth };
    case "right":
      return { zoom: 1.08, push: 0.06 * g * depth, slide: lerp(-0.028, 0.028, g) * depth };
    case "rush":
      return { zoom: 1.02 + 0.6 * rush(u), push: 0.55 * rush(u) * depth, slide: 0 };
    case "punch": {
      const hit = 1 - spring({ frame: Math.max(0, sec) * fps, fps, config: { damping: 26, stiffness: 190, mass: 1 } });
      return { zoom: 1.03 + 0.07 * hit, push: (0.1 * hit + 0.1 * g) * depth, slide: 0 };
    }
    default:
      return { zoom: 1.02, push: 0, slide: 0 };
  }
};

/**
 * Un plan qui remplit un cadre W×H, centré sur son point important.
 * from / to : quand il joue (secondes, dans le film). t : instant présent.
 */
export const Media: React.FC<{ shot: Shot; W: number; H: number; t: number; from: number; to: number }> = ({ shot, W, H, t, from, to }) => {
  const { fps } = useVideoConfig();
  const m = MEDIA[shot.id];
  const u = clamp01((t - from) / (to - from));
  const wide = W > H;
  const c0: Center = (wide ? (shot.ch ?? shot.c) : shot.c) ?? [0.5, 0.5];
  const c1: Center = wide ? c0 : (shot.to ?? c0);
  const p = easeInOut(u);
  const c = [lerp(c0[0], c1[0], p), lerp(c0[1], c1[1], p)];
  const base = Math.max(W / m.w, H / m.h);
  const cam = camera(shot, u, t - from, fps);
  const w = m.w * base * cam.zoom;
  const h = m.h * base * cam.zoom;
  const x = Math.min(0, Math.max(W - w, W / 2 - c[0] * w));
  const y = Math.min(0, Math.max(H - h, H / 2 - c[1] * h));
  const video = m.src.endsWith(".mp4");
  // le travelling vise le point important, tel qu'il est vraiment dans le cadre
  const focus: Center = shot.aim ?? [(W / 2 - x) / w, (H / 2 - y) / h];
  const style: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: w, height: h, maxWidth: "none", transform: `translate(${x}px, ${y}px)` };
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#000" }}>
      {video ? (
        <Sequence from={Math.round(from * fps)} layout="none">
          <OffthreadVideo src={staticFile(m.src)} muted playbackRate={shot.speed ?? 1} style={style} />
        </Sequence>
      ) : shot.move === "still" && !shot.to ? (
        <Img src={staticFile(m.src)} style={style} />
      ) : (
        <Dolly src={m.src} W={W} H={H} view={{ x, y, w, h, focus, push: cam.push, slide: cam.slide }} />
      )}
    </div>
  );
};
