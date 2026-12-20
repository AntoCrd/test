import React from "react";
import { AbsoluteFill, Easing } from "remotion";
import { COLORS, FILM, SCENE_PHOTOS, SERIF, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { PhotoContent } from "../components/Photo";
import { gradeFilter, Vignette } from "../components/Texture";
import { clamp01, easeInOut, prog, spr } from "../lib/anim";
import { fadeText } from "./Film";

/** Un chiffre de l'horloge qui roule vers le haut quand il change. */
const RollChar: React.FC<{ from: string; to: string; p: number; size: number }> = ({ from, to, p, size }) => {
  const w = from === ":" ? size * 0.28 : size * 0.56;
  const one = (ch: string, y: number, o: number) => (
    <div
      style={{
        position: "absolute",
        left: 0,
        width: w,
        top: 0,
        textAlign: "center",
        transform: `translateY(${y}em)`,
        opacity: o,
        filter: o > 0.02 && o < 0.98 ? `blur(${(1 - o) * 0.06}em)` : undefined,
      }}
    >
      {ch}
    </div>
  );
  return (
    <div style={{ position: "relative", width: w, height: size * 1.15, overflow: "hidden" }}>
      {from === to ? (
        one(from, 0, 1)
      ) : (
        <>
          {one(from, -0.7 * p, 1 - p)}
          {one(to, 0.7 * (1 - p), p)}
        </>
      )}
    </div>
  );
};

/** Minuit : 23:59 -> 00:00 sur une image de nuit, puis le carton de fin. */
export const Midnight: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const T = TIMELINE;
  const K = L.card;
  const bgIn = prog(t, T.midnight + 0.3, T.midnight + 1.4, easeInOut);
  const push = Easing.bezier(0.33, 0, 0.67, 1)(clamp01((t - T.midnight) / (T.outro - T.midnight)));
  const flash = prog(t, T.newYear, T.newYear + 0.12) * (1 - prog(t, T.newYear + 0.12, T.newYear + 0.9, easeInOut));

  const clockIn = spr(t, T.midnight + 0.7, fps, { damping: 200, stiffness: 70 });
  const clockOut = prog(t, T.endCard - 0.2, T.endCard + 0.35, easeInOut);
  const before = FILM.before.time.split("");
  const after = FILM.after.time.split("");
  const n = before.length;
  const pFor = (i: number) => spr(t, T.newYear + (n - 1 - i) * 0.08, fps, { damping: 22, stiffness: 150 });
  const dateP = prog(t, T.newYear + 0.15, T.newYear + 0.6, easeInOut);

  const eIn = (d: number) => spr(t, T.endCard + 0.25 + d, fps, { damping: 200, stiffness: 60 });
  const out = prog(t, T.outro, T.outro + 0.7, easeInOut);

  const small: React.CSSProperties = { fontSize: K.smallSize, fontWeight: 500, letterSpacing: "0.45em", color: COLORS.text };
  const dim = 0.42 + 0.12 * flash - 0.12 * prog(t, T.endCard - 0.2, T.endCard + 0.6, easeInOut);

  return (
    <AbsoluteFill style={{ opacity: 1 - out, color: COLORS.text }}>
      <AbsoluteFill style={{ opacity: bgIn, transform: `scale(${1.03 + 0.06 * push})`, filter: gradeFilter(dim) }}>
        <PhotoContent id={SCENE_PHOTOS.midnight} large />
      </AbsoluteFill>
      <Vignette />

      {/* horloge */}
      {clockOut < 1 && (
        <div style={{ position: "absolute", left: 0, width: L.W, top: K.cy, transform: "translateY(-50%)", textAlign: "center", ...fadeText(clockIn, clockOut, 20) }}>
          <div style={{ position: "relative", height: K.smallSize * 1.4 }}>
            <div style={{ ...small, position: "absolute", width: "100%", opacity: (1 - dateP) * 0.8 }}>{FILM.before.date}</div>
            <div style={{ ...small, position: "absolute", width: "100%", opacity: dateP * 0.8 }}>{FILM.after.date}</div>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              fontSize: K.clockSize,
              fontWeight: 200,
              lineHeight: 1.15,
              fontVariantNumeric: "tabular-nums",
              letterSpacing: "-0.02em",
              marginTop: K.smallSize * 0.6,
            }}
          >
            {before.map((ch, i) => (
              <RollChar key={i} from={ch} to={after[i]} p={t < T.newYear ? 0 : pFor(i)} size={K.clockSize} />
            ))}
          </div>
        </div>
      )}

      {/* carton de fin */}
      {t >= T.endCard && (
        <>
          <div style={{ position: "absolute", left: 0, width: L.W, top: K.cy, transform: "translateY(-50%)", textAlign: "center" }}>
            <div style={{ fontFamily: SERIF, fontSize: K.titleSize, lineHeight: 1, ...fadeText(eIn(0), 0, 26) }}>{FILM.endTitle}</div>
            <div style={{ ...small, marginTop: K.smallSize * 1.3, opacity: 0.8, ...fadeText(eIn(0.35), 0, 0), letterSpacing: "0.6em" }}>{FILM.endLine}</div>
          </div>
          <div
            style={{
              position: "absolute",
              left: 0,
              width: L.W,
              bottom: L.bars + K.smallSize * 2.2,
              textAlign: "center",
              ...small,
              fontSize: K.smallSize * 0.8,
              opacity: 0.55,
              ...fadeText(eIn(0.7), 0, 0),
            }}
          >
            {FILM.credit}
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};
