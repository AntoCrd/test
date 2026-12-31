import React from "react";
import { AbsoluteFill, Easing } from "remotion";
import { COLORS, FINAL_PHOTO, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { PhotoContent } from "../components/Photo";
import { clamp01, easeInOut, lerp, prog } from "../lib/anim";
import { calGeometry } from "./Calendar";

const close = Easing.bezier(0.55, 0, 0.2, 1);

/** Dernière photo, plan lent, qui se referme en rond blanc : le 1er janvier. */
export const Final: React.FC<{ L: Layout; t: number }> = ({ L, t }) => {
  const T = TIMELINE;
  const g = calGeometry(L, 2000); // seul ringD compte ici
  const r1 = (g.ringD * L.calendar.zoom) / 2;
  const fadeIn = prog(t, T.final - 0.35, T.final + 0.35, easeInOut);
  const push = clamp01((t - T.final) / (T.close + 0.6 - T.final));
  const p = close(prog(t, T.close, T.close + 0.6, (n) => n));
  const R = lerp(Math.hypot(L.W, L.H) / 2 + 10, r1, p);
  const white = prog(t, T.close + 0.3, T.close + 0.58, easeInOut);
  return (
    <AbsoluteFill style={{ opacity: fadeIn, clipPath: p > 0 ? `circle(${R}px at 50% 50%)` : undefined }}>
      <AbsoluteFill style={{ transform: `scale(${1.03 + 0.07 * push})` }}>
        <PhotoContent id={FINAL_PHOTO} large from={T.final - 0.35} />
      </AbsoluteFill>
      {white > 0 && <AbsoluteFill style={{ background: COLORS.today, opacity: white }} />}
    </AbsoluteFill>
  );
};
