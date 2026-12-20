import React from "react";
import { AbsoluteFill } from "remotion";
import { CALENDAR, COLORS, MONTHS, TIMELINE } from "../config";
import type { Layout, Rect } from "../layout";
import { PhotoContent } from "../components/Photo";
import { clamp01, lerp, lerpRect, prog, SOFT, spr } from "../lib/anim";
import { indexAt, MONTH_CUTS } from "../lib/timeline";
import { calGeometry } from "./Calendar";

const BORDER = "0 0 0 1.5px rgba(255,255,255,0.08)";

/** Position continue du carrousel (0 = janvier ... 11 = décembre). */
const carouselPos = (t: number, fps: number) => {
  const k = Math.max(0, indexAt(MONTH_CUTS, t));
  if (k === 0) return 0;
  return lerp(k - 1, k, spr(t, MONTH_CUTS[k], fps, { damping: 30, stiffness: 150 }));
};

/**
 * Les 12 mois en carrousel de cartes photo (façon Souvenirs / App Store).
 * La carte de janvier sort du 31 décembre ; celle de décembre devient la grande tuile des widgets.
 */
export const Carousel: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const C = L.carousel;
  const g = calGeometry(L);
  const pos = carouselPos(t, fps);
  const enter = spr(t, TIMELINE.pop + 0.7, fps, SOFT);
  const exit = spr(t, TIMELINE.bento, fps, { damping: 26, stiffness: 110 });
  const pop = spr(t, TIMELINE.pop, fps, { damping: 19, stiffness: 120 });
  const startD = g.ringD * L.calendar.zoom;
  const start: Rect = { x: L.W / 2 - startD / 2, y: L.H / 2 - startD / 2, w: startD, h: startD };
  const white = 1 - prog(t, TIMELINE.pop, TIMELINE.pop + 0.3);
  const cy = C.card.y + C.card.h / 2;
  const label = clamp01(spr(t, TIMELINE.pop + 0.85, fps, SOFT)) * (1 - prog(t, TIMELINE.bento - 0.05, TIMELINE.bento + 0.3));

  return (
    <AbsoluteFill>
      {MONTHS.map((mo, i) => {
        const d = i - pos;
        const ad = Math.min(1, Math.abs(d));
        const isLast = i === MONTHS.length - 1;
        if (Math.abs(d) > 2.6 && !(isLast && exit > 0)) return null;
        const scale = lerp(1, C.sideScale, ad);
        const w = C.card.w * scale;
        const h = C.card.h * scale;
        const slideIn = i === 0 ? 0 : (1 - enter) * 260;
        const cx = L.W / 2 + d * C.spacing + slideIn;
        let rect: Rect = { x: cx - w / 2, y: cy - h / 2, w, h };
        let radius = 40;
        let rot = 0;
        let opacity = (1 - 0.6 * ad) * (i === 0 ? 1 : enter);
        if (i === 0 && pop < 1.2) {
          rect = lerpRect(start, rect, pop);
          radius = lerp(startD / 2, 40, clamp01(pop * 1.4));
          rot = lerp(-8, 0, clamp01(pop));
        }
        if (isLast) {
          rect = lerpRect(rect, L.bento.hero, exit);
          radius = lerp(40, 34, exit);
        } else {
          opacity *= 1 - exit;
          rect = { ...rect, y: rect.y + exit * 40 };
        }
        if (opacity <= 0.001) return null;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: rect.x,
              top: rect.y,
              width: rect.w,
              height: rect.h,
              borderRadius: radius,
              overflow: "hidden",
              opacity,
              transform: `rotate(${rot}deg)`,
              boxShadow: BORDER,
              background: COLORS.surface,
              zIndex: isLast ? 2 : 1,
            }}
          >
            {/* légère parallaxe : la photo glisse un peu moins vite que la carte */}
            <div style={{ position: "absolute", inset: 0, transform: `translateX(${-d * 60 * (1 - exit)}px) scale(${1.12 - 0.06 * (1 - ad)})` }}>
              <PhotoContent id={mo.photo} large={ad < 0.5} />
            </div>
            {i === 0 && white > 0 && <div style={{ position: "absolute", inset: 0, background: COLORS.today, opacity: white }} />}
          </div>
        );
      })}

      {/* année + nom du mois sous la carte */}
      <div style={{ position: "absolute", left: 0, width: L.W, top: C.labelY, textAlign: "center", opacity: label }}>
        <div style={{ fontSize: C.yearSize, fontWeight: 600, letterSpacing: C.yearSize * 0.28, color: COLORS.secondary }}>{CALENDAR.year}</div>
        <div style={{ position: "relative", height: C.labelSize * 1.2, marginTop: C.yearSize * 0.3 }}>
          {MONTHS.map((mo, i) => {
            const d = i - pos;
            if (Math.abs(d) > 1) return null;
            const a = Math.abs(d);
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: 0,
                  width: L.W,
                  fontSize: C.labelSize,
                  fontWeight: 720,
                  letterSpacing: -C.labelSize * 0.03,
                  lineHeight: 1.1,
                  color: COLORS.text,
                  opacity: clamp01(1 - a * 1.8),
                  transform: `translateX(${d * 220}px)`,
                  filter: a > 0.02 ? `blur(${a * 16}px)` : undefined,
                }}
              >
                {mo.label}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
