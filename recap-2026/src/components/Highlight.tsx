import React from "react";
import { COLORS } from "../config";

/**
 * Surlignage façon feutre : une bande jaune aux bords légèrement irréguliers
 * qui se dessine de gauche à droite derrière le texte (progress 0..1).
 */
export const Highlight: React.FC<{ progress: number; children: React.ReactNode; color?: string }> = ({
  progress,
  children,
  color = COLORS.highlighter,
}) => (
  <span style={{ position: "relative", display: "inline-block", whiteSpace: "nowrap" }}>
    <svg
      viewBox="0 0 100 20"
      preserveAspectRatio="none"
      style={{
        position: "absolute",
        left: "-0.08em",
        right: "-0.08em",
        width: "calc(100% + 0.16em)",
        top: "38%",
        height: "52%",
        zIndex: 0,
        clipPath: `inset(0 ${(1 - progress) * 100}% 0 0)`,
        transform: "rotate(-1.2deg)",
      }}
    >
      <path d="M1.5,3.2 C20,1.4 45,2.6 70,1.6 C82,1.2 92,2.2 98.8,1.9 L99.4,17.6 C80,18.9 60,17.8 40,18.7 C25,19.2 12,18.2 0.8,18.9 Z" fill={color} />
    </svg>
    <span style={{ position: "relative", zIndex: 1 }}>{children}</span>
  </span>
);
