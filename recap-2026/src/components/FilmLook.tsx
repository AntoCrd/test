import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { FILM, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { easeInOut, prog } from "../lib/anim";

/** Grain, vignettage et bandes cinéma, par-dessus les photos (pas sur le calendrier). */
export const FilmLook: React.FC<{ L: Layout; t: number; frame: number }> = ({ L, t, frame }) => {
  const T = TIMELINE;
  const on = prog(t, T.open - 0.1, T.open + 0.5, easeInOut) * (1 - prog(t, T.close + 0.2, T.close + 0.6, easeInOut));
  if (on <= 0) return null;
  const tile = Math.floor(frame / 2) % 6;
  const ox = ((frame * 37) % 60) - 30;
  const oy = ((frame * 53) % 60) - 30;
  const horizontal = L.W > L.H;
  const barH = horizontal && FILM.bars ? Math.round((L.H - L.W / 2.39) / 2) * on : 0;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {FILM.vignette > 0 && (
        <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,${FILM.vignette * on}) 100%)` }} />
      )}
      {FILM.grain > 0 && (
        <Img
          src={staticFile(`grain/g${tile}.png`)}
          style={{
            position: "absolute",
            left: -40 + ox,
            top: -40 + oy,
            width: L.W + 80,
            height: L.H + 80,
            objectFit: "cover",
            mixBlendMode: "overlay",
            opacity: FILM.grain * on * 2,
          }}
        />
      )}
      {barH > 0 && (
        <>
          <div style={{ position: "absolute", left: 0, top: 0, width: L.W, height: barH, background: "#000" }} />
          <div style={{ position: "absolute", left: 0, bottom: 0, width: L.W, height: barH, background: "#000" }} />
        </>
      )}
    </AbsoluteFill>
  );
};
