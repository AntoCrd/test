import React from "react";
import { AbsoluteFill, Easing } from "remotion";
import { COLORS, FILM, SCENE_PHOTOS, SERIF, SHOTS, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { PhotoContent } from "../components/Photo";
import { gradeFilter, Vignette } from "../components/Texture";
import { clamp01, easeInOut, lerp, prog, spr } from "../lib/anim";
import { indexAt, MONTAGE_CUTS, SHOT_CUTS } from "../lib/timeline";
import { calGeometry } from "./Calendar";
import { barHeight, Bars } from "../components/Bars";

const drift = Easing.bezier(0.33, 0, 0.67, 1);

/** Apparition de texte façon générique : fondu, léger flou, petite montée. */
export const fadeText = (inP: number, outP = 0, rise = 18): React.CSSProperties => ({
  opacity: clamp01(inP) * (1 - outP),
  transform: `translateY(${(1 - clamp01(inP)) * rise - outP * rise * 0.6}px)`,
  filter: inP < 0.98 || outP > 0.02 ? `blur(${(1 - clamp01(inP)) * 10 + outP * 8}px)` : undefined,
});

/** Un plan : lente poussée caméra et dérive latérale, alternée d'un plan à l'autre. */
const Shot: React.FC<{ id: Parameters<typeof PhotoContent>[0]["id"]; u: number; dir: number; push?: number; dim?: number }> = ({ id, u, dir, push = 0.07, dim = 1 }) => {
  const e = drift(clamp01(u));
  return (
    <AbsoluteFill style={{ transform: `scale(${1.04 + push * e}) translateX(${dir * (e - 0.5) * 1.6}%)`, filter: gradeFilter(dim) }}>
      <PhotoContent id={id} large />
    </AbsoluteFill>
  );
};

/** Ouverture, un plan par mois, puis montage rapide. */
export const Film: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const T = TIMELINE;
  const C = L.caption;
  const montage = t >= T.montage;

  // --- ouverture : le rond blanc du 31 s'ouvre sur le premier plan
  const g = calGeometry(L);
  const r0 = (g.ringD * L.calendar.zoom) / 2;
  const iris = prog(t, T.open, T.open + 0.9, easeInOut);
  const R = lerp(r0, Math.hypot(L.W, L.H) / 2 + 10, iris);
  const white = 1 - prog(t, T.open + 0.05, T.open + 0.5);

  // --- carton titre sur le premier plan
  const tIn = (d: number) => spr(t, T.open + 0.55 + d * 0.6, fps, { damping: 200, stiffness: 80 });
  const tOut = prog(t, T.shots - 1.25, T.shots - 0.85, easeInOut);
  const titleDim = clamp01(tIn(0)) * (1 - tOut);

  let layers: React.ReactNode;
  let caption: React.ReactNode = null;
  if (!montage) {
    const k = Math.max(0, indexAt(SHOT_CUTS, t));
    const start = SHOT_CUTS[k];
    const end = SHOT_CUTS[k + 1] ?? T.montage;
    const u = (t - start) / (end - start);
    const fade = k === 0 ? 1 : prog(t, start, start + 0.1);
    const prevK = k - 1;
    layers = (
      <>
        {prevK >= 0 && fade < 1 && <Shot id={SHOTS[prevK].photo} u={1} dir={prevK % 2 ? -1 : 1} />}
        <AbsoluteFill style={{ opacity: fade }}>
          <Shot id={SHOTS[k].photo} u={u} dir={k % 2 ? -1 : 1} push={k === 0 ? 0.1 : 0.07} dim={1 - 0.45 * titleDim} />
        </AbsoluteFill>
      </>
    );
    // légende du plan
    const capStart = k === 0 ? T.shots - 0.75 : start + 0.12;
    const cIn = spr(t, capStart, fps, { damping: 200, stiffness: 120 });
    const cOut = prog(t, end - 0.14, end, easeInOut);
    const s = SHOTS[k];
    const num = String(k + 1).padStart(2, "0");
    const small: React.CSSProperties = { fontFamily: "Inter", fontSize: C.smallSize, fontWeight: 500, letterSpacing: C.smallSize * 0.42, color: COLORS.text, opacity: 0.75 };
    caption =
      t >= capStart ? (
        C.inBar ? (
          <div style={{ position: "absolute", left: 0, width: L.W, top: C.y - C.size * 0.62, textAlign: "center", ...fadeText(cIn, cOut, 10) }}>
            <span style={{ ...small, marginRight: C.size * 0.5 }}>{num}</span>
            <span style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: C.size, color: COLORS.text }}>{s.caption}</span>
            <span style={{ ...small, marginLeft: C.size * 0.5 }}>{s.place.toUpperCase()}</span>
          </div>
        ) : (
          <div style={{ position: "absolute", left: C.x, top: C.y - C.size, ...fadeText(cIn, cOut, 14) }}>
            <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: C.size, lineHeight: 1, color: COLORS.text, textShadow: "0 2px 24px rgba(0,0,0,0.35)" }}>{s.caption}</div>
            <div style={{ ...small, marginTop: 16 }}>
              {num} — {s.place.toUpperCase()}
            </div>
          </div>
        )
      ) : null;
  } else {
    // --- montage : coupes sèches, petit "punch" à chaque coupe
    const ids = SCENE_PHOTOS.montage;
    const k = Math.max(0, indexAt(MONTAGE_CUTS, t));
    const p = spr(t, MONTAGE_CUTS[k], fps, { damping: 26, stiffness: 240 });
    layers = (
      <AbsoluteFill style={{ transform: `scale(${1.12 - 0.07 * p})`, filter: gradeFilter(1.02) }}>
        <PhotoContent id={ids[k]} large />
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{ clipPath: iris < 1 ? `circle(${R}px at 50% 50%)` : undefined, background: COLORS.background }}>
      {layers}
      <Vignette />
      {white > 0 && <AbsoluteFill style={{ background: COLORS.today, opacity: white }} />}

      {/* carton d'ouverture */}
      {t < T.shots && titleDim > 0.001 && (
        <div style={{ position: "absolute", left: 0, width: L.W, top: L.card.cy, transform: "translateY(-50%)", textAlign: "center", color: COLORS.text }}>
          <div
            style={{
              fontSize: L.card.smallSize,
              fontWeight: 500,
              letterSpacing: `${lerp(0.7, 0.45, clamp01(tIn(0)))}em`,
              ...fadeText(tIn(0), tOut, 0),
            }}
          >
            {FILM.presents}
          </div>
          <div style={{ fontFamily: SERIF, fontSize: L.card.titleSize, lineHeight: 1, marginTop: L.card.smallSize * 0.8, ...fadeText(tIn(0.25), tOut, 26) }}>{FILM.title}</div>
          <div
            style={{
              fontSize: L.card.smallSize,
              fontWeight: 500,
              letterSpacing: `${lerp(0.7, 0.45, clamp01(tIn(0.5)))}em`,
              marginTop: L.card.smallSize * 1.2,
              opacity: 0.8,
              ...fadeText(tIn(0.5), tOut, 0),
            }}
          >
            {FILM.tagline}
          </div>
        </div>
      )}
      <Bars L={L} h={barHeight(L, t, fps)} />
      {caption}
    </AbsoluteFill>
  );
};
