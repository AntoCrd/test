import React from "react";
import { AbsoluteFill } from "remotion";
import { COLORS, ENDING, SIGNATURE, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { Highlight } from "../components/Highlight";
import { clamp01, easeInOut, prog, spr } from "../lib/anim";

/** Montée + flou qui se dissipe (entrée), puis l'inverse (sortie). */
const reveal = (p: number, exit: number): React.CSSProperties => ({
  display: "inline-block",
  opacity: clamp01(p * 1.4) * (1 - exit),
  transform: `translateY(${(1 - p) * 0.35 - exit * 0.3}em)`,
  filter: p < 0.98 || exit > 0.02 ? `blur(${(1 - Math.min(1, p)) * 0.08 + exit * 0.08}em)` : undefined,
});

/** Textes de fin, enchaînés à parts égales entre TIMELINE.ending et TIMELINE.outro. */
export const Ending: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const E = L.ending;
  const span = (TIMELINE.outro - TIMELINE.ending) / ENDING.length;
  return (
    <AbsoluteFill>
      {ENDING.map((card, ci) => {
        const t0 = TIMELINE.ending + 0.35 + ci * span;
        const last = ci === ENDING.length - 1;
        const tEnd = last ? TIMELINE.outro + 0.1 : TIMELINE.ending + (ci + 1) * span + 0.25;
        if (t < t0 - 0.05 || t > tEnd + 0.4) return null;
        const exit = prog(t, tEnd - 0.3, tEnd + 0.15, easeInOut);
        const lines = card.big.split("\n");
        const longest = Math.max(...lines.map((l) => l.length));
        const size = Math.min(E.bigSize, E.maxW / (longest * 0.56));
        const nWords = card.big.split(/\s+/).length;
        const hlStart = t0 + 0.15 + nWords * 0.07;
        const hl = prog(t, hlStart, hlStart + 0.45, easeInOut);
        const p0 = spr(t, t0 - 0.05, fps, { damping: 200, stiffness: 120 });
        let wordIndex = 0;
        return (
          <div key={ci} style={{ position: "absolute", left: 0, width: L.W, top: E.cy, transform: "translateY(-50%)", textAlign: "center" }}>
            {card.small && (
              <div style={{ fontSize: E.smallSize, fontWeight: 600, letterSpacing: E.smallSize * 0.3, color: COLORS.secondary, marginBottom: size * 0.14 }}>
                <span style={reveal(p0, exit)}>{card.small}</span>
              </div>
            )}
            {lines.map((line, li) => (
              <div key={li} style={{ fontSize: size, fontWeight: 760, letterSpacing: -size * 0.035, lineHeight: 1.06, color: COLORS.text, whiteSpace: "nowrap" }}>
                {line.split(" ").map((w, wi, arr) => {
                  const p = spr(t, t0 + wordIndex++ * 0.07, fps, { damping: 22, stiffness: 130 });
                  return (
                    <React.Fragment key={wi}>
                      <span style={reveal(p, exit)}>{card.highlight === w ? <Highlight progress={hl}>{w}</Highlight> : w}</span>
                      {wi < arr.length - 1 ? " " : ""}
                    </React.Fragment>
                  );
                })}
              </div>
            ))}
            {last && SIGNATURE && (
              <div style={{ marginTop: size * 0.32, fontSize: E.smallSize, fontWeight: 500, color: COLORS.secondary }}>
                <span style={reveal(spr(t, t0 + 0.5, fps, { damping: 200, stiffness: 120 }), exit)}>{SIGNATURE}</span>
              </div>
            )}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
