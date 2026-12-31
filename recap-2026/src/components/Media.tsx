import React from "react";
import { Img, OffthreadVideo, Sequence, staticFile, useVideoConfig } from "remotion";
import { Center, Shot } from "../config";
import { MEDIA } from "../media.generated";

/**
 * Un plan qui remplit un cadre W×H, centré sur son point important. Aucun zoom ni effet : l'image est fixe, la vidéo joue.
 * from : quand il commence à jouer (secondes, dans le film).
 */
export const Media: React.FC<{ shot: Shot; W: number; H: number; from: number }> = ({ shot, W, H, from }) => {
  const { fps } = useVideoConfig();
  const m = MEDIA[shot.id];
  const c: Center = (W > H ? (shot.ch ?? shot.c) : shot.c) ?? [0.5, 0.5];
  const s = Math.max(W / m.w, H / m.h);
  const w = m.w * s;
  const h = m.h * s;
  const x = Math.min(0, Math.max(W - w, W / 2 - c[0] * w));
  const y = Math.min(0, Math.max(H - h, H / 2 - c[1] * h));
  const style: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: w, height: h, maxWidth: "none", transform: `translate(${x}px, ${y}px)` };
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
