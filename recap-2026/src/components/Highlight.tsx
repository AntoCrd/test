import React from "react";
import { COLORS } from "../config";

/**
 * Surlignage façon feutre : une bande jaune aux bords légèrement irréguliers se
 * dessine de gauche à droite (progress 0..1). Sur fond noir, la partie surlignée
 * du texte passe en noir au fil du trait, pour rester lisible.
 */
export const Highlight: React.FC<{ progress: number; children: React.ReactNode; color?: string; inkColor?: string }> = ({
  progress,
  children,
  color = COLORS.highlighter,
  inkColor = "#000",
}) => {
  const clip = `inset(-20% ${(1 - progress) * 100}% -20% -2%)`;
  return (
    <span style={{ position: "relative", display: "inline-block", whiteSpace: "nowrap" }}>
      <svg
        viewBox="0 0 100 20"
        preserveAspectRatio="none"
        style={{
          position: "absolute",
          left: "-0.1em",
          width: "calc(100% + 0.2em)",
          top: "8%",
          height: "92%",
          clipPath: `inset(0 ${(1 - progress) * 100}% 0 0)`,
          transform: "rotate(-1deg)",
        }}
      >
        <path d="M1.5,2.4 C20,0.8 45,2.2 70,1.2 C82,0.8 92,1.8 98.8,1.4 L99.4,18.4 C80,19.4 60,18.4 40,19.2 C25,19.6 12,18.8 0.8,19.4 Z" fill={color} />
      </svg>
      <span style={{ position: "relative" }}>{children}</span>
      <span style={{ position: "absolute", left: 0, top: 0, color: inkColor, clipPath: clip }}>{children}</span>
    </span>
  );
};
