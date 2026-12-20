import React from "react";
import { AbsoluteFill } from "remotion";
import { COLORS, SCENE_PHOTOS, TIMELINE, TITLE } from "../config";
import type { Layout } from "../layout";
import { Photo } from "../components/Photo";
import { clamp01, easeIn, lerp, prog, rectStyle, spr } from "../lib/anim";

/** Position du point rouge qui remplace le "0" de 2026. */
export const titleGeometry = (L: Layout) => {
  const T = L.title;
  const chars = TITLE.big.split("");
  const box = T.size * 0.64;
  const x0 = T.cx - (chars.length * box) / 2;
  const zi = Math.max(0, chars.indexOf("0"));
  return {
    chars,
    box,
    x0,
    zi,
    dot: { x: x0 + (zi + 0.5) * box, y: T.cy },
    dotD: T.size * 0.6,
  };
};

export const Title: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const T = L.title;
  const g = titleGeometry(L);
  const t0 = TIMELINE.title;
  const exit = prog(t, TIMELINE.band, TIMELINE.band + 0.35, easeIn);
  const pulse = 1 + 0.12 * Math.sin(Math.PI * prog(t, TIMELINE.contract + 1.3, TIMELINE.contract + 1.65));
  const small = spr(t, t0 - 0.05, fps, { damping: 200, stiffness: 140 });
  const vertical = L.months.mode === "strip";
  const ph = spr(t, t0 + 0.05, fps, { damping: 20, stiffness: 110 });
  const photoDx = vertical ? 0 : lerp(-700, 0, ph) - 700 * exit;
  const photoDy = vertical ? lerp(-900, 0, ph) - 900 * exit : 0;

  return (
    <AbsoluteFill>
      {/* photo */}
      {t >= t0 && (
        <div
          style={{
            ...rectStyle(T.photo),
            borderRadius: 28,
            overflow: "hidden",
            transform: `translate(${photoDx}px, ${photoDy}px) rotate(${lerp(-12, T.photoRotate, ph)}deg)`,
            boxShadow: "0 30px 80px rgba(0,0,0,0.5)",
            border: "10px solid #fff",
            boxSizing: "border-box",
          }}
        >
          <Photo id={SCENE_PHOTOS.title} large style={{ width: "100%", height: "100%" }} />
        </div>
      )}
      {/* JAN – DEC */}
      <div
        style={{
          position: "absolute",
          left: 0,
          width: L.W,
          ...(vertical ? {} : { left: g.x0, width: g.chars.length * g.box }),
          top: T.cy - T.size * 0.5 - T.smallSize * 2.1,
          textAlign: "center",
          fontSize: T.smallSize,
          fontWeight: 600,
          letterSpacing: T.smallSize * 0.22,
          color: "rgba(255,255,255,0.72)",
          opacity: clamp01(small) * (1 - exit),
          transform: `translateY(${(1 - small) * 24 - exit * 30}px)`,
          filter: small < 0.98 || exit > 0 ? `blur(${(1 - clamp01(small)) * 12 + exit * 10}px)` : undefined,
        }}
      >
        {TITLE.small}
      </div>
      {/* chiffres */}
      {g.chars.map((ch, i) => {
        if (i === g.zi) return null;
        const p = spr(t, t0 + 0.04 * i, fps, { damping: 20, stiffness: 160 });
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: g.x0 + i * g.box,
              width: g.box,
              top: T.cy - T.size * 0.6,
              height: T.size * 1.2,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                fontSize: T.size,
                lineHeight: `${T.size * 1.2}px`,
                fontWeight: 800,
                letterSpacing: -T.size * 0.02,
                color: "#fff",
                textAlign: "center",
                transform: `translateY(${(1 - p) * T.size * 1.25 + exit * T.size * 1.25}px)`,
              }}
            >
              {ch}
            </div>
          </div>
        );
      })}
      {/* le point (remis au PostWorld à partir de TIMELINE.band) */}
      {t < TIMELINE.band && (
        <div
          style={{
            position: "absolute",
            left: g.dot.x - g.dotD / 2,
            top: g.dot.y - g.dotD / 2,
            width: g.dotD,
            height: g.dotD,
            borderRadius: "50%",
            background: COLORS.red,
            transform: `scale(${pulse})`,
          }}
        />
      )}
    </AbsoluteFill>
  );
};
