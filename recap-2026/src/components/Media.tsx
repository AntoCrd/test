import React from "react";
import { Easing, Img, OffthreadVideo, Sequence, spring, staticFile, useVideoConfig } from "remotion";
import { Center, Shot } from "../config";
import { clamp01, easeInOut, lerp } from "../lib/anim";
import { MEDIA } from "../media.generated";

const glide = Easing.bezier(0.3, 0.35, 0.3, 1);
const rush = Easing.bezier(0.5, 0, 0.6, 1);

const zoomAt = (shot: Shot, u: number, sec: number, fps: number) => {
  switch (shot.move ?? "in") {
    case "in":
      return 1.02 + 0.09 * glide(u);
    case "out":
      return 1.14 - 0.11 * glide(u);
    case "rush":
      return 1.02 + 0.75 * rush(u);
    case "punch":
      return 1.13 - 0.1 * spring({ frame: Math.max(0, sec) * fps, fps, config: { damping: 24, stiffness: 170, mass: 1 } }) + 0.03 * glide(u);
    default:
      return 1.02;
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
  const c0: Center = (W > H ? (shot.ch ?? shot.c) : shot.c) ?? [0.5, 0.5];
  const c1: Center = W > H ? c0 : (shot.to ?? c0);
  const p = easeInOut(u);
  const c = [lerp(c0[0], c1[0], p), lerp(c0[1], c1[1], p)];
  const base = Math.max(W / m.w, H / m.h);
  const z = zoomAt(shot, u, t - from, fps);
  const w = m.w * base;
  const h = m.h * base;
  const x = Math.min(0, Math.max(W - w * z, W / 2 - c[0] * w * z));
  const y = Math.min(0, Math.max(H - h * z, H / 2 - c[1] * h * z));
  const style: React.CSSProperties = {
    position: "absolute",
    left: 0,
    top: 0,
    width: w,
    height: h,
    maxWidth: "none",
    transformOrigin: "0 0",
    transform: `translate(${x}px, ${y}px) scale(${z})`,
    willChange: "transform",
  };
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#000" }}>
      {m.src.endsWith(".mp4") ? (
        <Sequence from={Math.round(from * fps)} layout="none">
          <OffthreadVideo src={staticFile(m.src)} muted playbackRate={shot.speed ?? 1} style={style} />
        </Sequence>
      ) : (
        <Img src={staticFile(m.src)} style={style} />
      )}
    </div>
  );
};
