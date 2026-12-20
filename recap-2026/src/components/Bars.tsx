import React from "react";
import { GRADE, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { easeInOut, prog, spr } from "../lib/anim";

/** Hauteur des bandes cinéma : elles entrent avec le premier plan et repartent avant la boucle. */
export const barHeight = (L: Layout, t: number, fps: number) => {
  if (!GRADE.letterbox) return 0;
  const T = TIMELINE;
  const barIn = spr(t, T.open + 0.3, fps, { damping: 200, stiffness: 70 });
  const barOut = prog(t, T.outro + 0.4, T.end - 0.4, easeInOut);
  return L.bars * barIn * (1 - barOut);
};

export const Bars: React.FC<{ L: Layout; h: number }> = ({ L, h }) =>
  h > 0.5 ? (
    <>
      <div style={{ position: "absolute", left: 0, top: 0, width: L.W, height: h, background: "#000" }} />
      <div style={{ position: "absolute", left: 0, bottom: 0, width: L.W, height: h, background: "#000" }} />
    </>
  ) : null;
