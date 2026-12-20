import React from "react";
import { AbsoluteFill } from "remotion";
import { BENTO, CALENDAR, COLORS, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { PhotoContent } from "../components/Photo";
import { clamp01, easeOut, lerp, prog, SOFT, spr } from "../lib/anim";

/** Grille de widgets façon keynote Apple : tuiles photo + chiffres qui comptent. */
export const Bento: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const B = L.bento;
  const t0 = TIMELINE.bento;
  const title = spr(t, t0 + 0.25, fps, SOFT);
  const kb = prog(t, t0, TIMELINE.mosaic + 0.6, (n) => n);

  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          left: B.hero.x,
          top: B.titleY,
          fontSize: B.titleSize,
          fontWeight: 740,
          letterSpacing: -B.titleSize * 0.03,
          color: COLORS.text,
          opacity: clamp01(title * 1.3),
          transform: `translateY(${(1 - title) * 30}px)`,
          filter: title < 0.98 ? `blur(${(1 - title) * 12}px)` : undefined,
        }}
      >
        {BENTO.title} <span style={{ color: COLORS.secondary }}>{CALENDAR.year}</span>
      </div>
      {B.tiles.map((tile, i) => {
        const ts = t0 + 0.4 + i * 0.09;
        const p = spr(t, ts, fps, { damping: 22, stiffness: 130 });
        if (p <= 0) return null;
        const r = tile.rect;
        const base: React.CSSProperties = {
          position: "absolute",
          left: r.x,
          top: r.y,
          width: r.w,
          height: r.h,
          borderRadius: 34,
          overflow: "hidden",
          opacity: clamp01(p * 1.3),
          transform: `scale(${lerp(0.9, 1, p)})`,
          filter: p < 0.98 ? `blur(${(1 - clamp01(p)) * 14}px)` : undefined,
          boxShadow: "0 0 0 1.5px rgba(255,255,255,0.07)",
        };
        if (tile.kind === "photo") {
          const id = BENTO.photos[tile.index];
          if (!id) return null;
          return (
            <div key={i} style={base}>
              <div style={{ position: "absolute", inset: 0, transform: `scale(${1.1 - 0.08 * kb})` }}>
                <PhotoContent id={id} large={r.w > 500} />
              </div>
            </div>
          );
        }
        const stat = BENTO.stats[tile.index];
        if (!stat) return null;
        const count = Math.round(stat.value * easeOut(prog(t, ts + 0.1, ts + 1.4, (n) => n)));
        const size = Math.min(B.statSize, (r.w - 72) / (String(stat.value).length * 0.62));
        return (
          <div key={i} style={{ ...base, background: COLORS.surface }}>
            <div style={{ position: "absolute", left: 36, bottom: 30 }}>
              <div
                style={{
                  fontSize: size,
                  fontWeight: 760,
                  letterSpacing: -size * 0.04,
                  lineHeight: 1,
                  color: COLORS.text,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {count.toLocaleString("fr-FR")}
                {stat.suffix ?? ""}
              </div>
              <div style={{ marginTop: 10, fontSize: B.statLabelSize, fontWeight: 550, color: COLORS.secondary }}>{stat.label}</div>
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
