import React from "react";
import { AbsoluteFill } from "remotion";
import { GRADE } from "../config";

/** Filtre d'étalonnage appliqué aux photos. */
export const gradeFilter = (extraBrightness = 1) =>
  `contrast(${GRADE.contrast}) saturate(${GRADE.saturation}) brightness(${GRADE.brightness * extraBrightness})`;

/** Vignettage doux. */
export const Vignette: React.FC = () =>
  GRADE.vignette > 0 ? (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,${GRADE.vignette}) 100%)` }} />
  ) : null;

/** Grain argentique animé, renouvelé 24 fois par seconde comme une pellicule. */
export const Grain: React.FC<{ W: number; H: number; frame: number; fps: number }> = ({ W, H, frame, fps }) => {
  if (GRADE.grain <= 0) return null;
  const seed = Math.floor((frame * 24) / fps);
  return (
    <AbsoluteFill style={{ mixBlendMode: "overlay", opacity: Math.min(1, GRADE.grain * 4), pointerEvents: "none" }}>
      <svg width={W} height={H} style={{ display: "block" }}>
        <filter id={`grain-${W}`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={seed} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width={W} height={H} filter={`url(#grain-${W})`} />
      </svg>
    </AbsoluteFill>
  );
};
