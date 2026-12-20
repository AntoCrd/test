import React from "react";
import { AbsoluteFill } from "remotion";
import { COLORS, MOMENTS, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { PhotoContent } from "../components/Photo";
import { ChevronLeft, HeartIcon, InfoIcon, ShareIcon, TrashIcon } from "../components/Icons";
import { clamp01, easeInOut, lerp, POP, prog, spr } from "../lib/anim";
import { indexAt, MOMENT_CUTS } from "../lib/timeline";
import { calGeometry } from "./Calendar";

/** Barre translucide façon iOS (matériau sombre). */
const glass: React.CSSProperties = {
  background: "rgba(18,18,20,0.62)",
  backdropFilter: "blur(40px) saturate(160%)",
  WebkitBackdropFilter: "blur(40px) saturate(160%)",
};

/** Position continue dans la pellicule : on "swipe" d'une photo à la suivante. */
export const viewerPos = (t: number, fps: number) => {
  const k = Math.max(0, indexAt(MOMENT_CUTS, t));
  if (k === 0) return 0;
  return lerp(k - 1, k, spr(t, MOMENT_CUTS[k], fps, { damping: 30, stiffness: 190 }));
};

/** App Photos de l'iPhone en mode sombre : une photo plein écran à la fois. */
export const Viewer: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const V = L.viewer;
  const pos = viewerPos(t, fps);
  const k = Math.round(pos);
  const frac = Math.abs(pos - k);
  const step = L.W + 36;

  // Ouverture : le rond blanc du 31 s'agrandit et révèle la photo.
  const g = calGeometry(L);
  const r0 = (g.ringD * L.calendar.zoom) / 2;
  const iris = prog(t, TIMELINE.photos, TIMELINE.photos + 0.75, easeInOut);
  const R = lerp(r0, Math.hypot(L.W, L.H) / 2 + 10, iris);
  const white = 1 - prog(t, TIMELINE.photos + 0.05, TIMELINE.photos + 0.4);
  const ui = prog(t, TIMELINE.photos + 0.5, TIMELINE.photos + 0.9) * (1 - prog(t, TIMELINE.bestOf - 0.3, TIMELINE.bestOf));
  const settle = 1 + 0.08 * (1 - iris);

  // Pellicule : la vignette active est plus large, la bande suit le défilement.
  const widths = MOMENTS.map((_, i) => lerp(V.thumbActiveW, V.thumbW, Math.min(1, Math.abs(i - pos))));
  const gapT = 4;
  const xs: number[] = [];
  let acc = 0;
  widths.forEach((w) => {
    xs.push(acc);
    acc += w + gapT;
  });
  const i0 = Math.floor(pos);
  const f = pos - i0;
  const i1 = Math.min(MOMENTS.length - 1, i0 + 1);
  const activeCenter = lerp(xs[i0] + widths[i0] / 2, xs[i1] + widths[i1] / 2, f);
  const stripLeft = L.W / 2 - activeCenter;

  const m = MOMENTS[k];
  const fav = m.favorite ? spr(t, MOMENT_CUTS[k] + 0.35, fps, POP) : 0;
  const iconRow = V.toolbarY ?? V.stripY + (V.stripH - V.iconSize) / 2;

  return (
    <AbsoluteFill style={{ clipPath: iris < 1 ? `circle(${R}px at 50% 50%)` : undefined, background: COLORS.background }}>
      {/* photos */}
      {MOMENTS.map((mo, i) => {
        const d = i - pos;
        if (Math.abs(d) > 1.05) return null;
        return (
          <div key={i} style={{ position: "absolute", left: d * step, top: 0, width: L.W, height: L.H, overflow: "hidden" }}>
            <div style={{ position: "absolute", inset: 0, transform: `scale(${settle})` }}>
              <PhotoContent id={mo.photo} large />
            </div>
          </div>
        );
      })}
      {white > 0 && <AbsoluteFill style={{ background: COLORS.today, opacity: white }} />}

      {/* barre du haut */}
      <div style={{ position: "absolute", left: 0, top: 0, width: L.W, height: V.topBarH, opacity: ui }}>
        <div style={{ position: "absolute", left: 0, top: 0, width: L.W, height: V.topBarH * 1.35, background: "linear-gradient(180deg, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.38) 55%, rgba(0,0,0,0) 100%)" }} />
        <div style={{ position: "absolute", left: 0, width: L.W, top: V.dateY, textAlign: "center", opacity: 1 - frac * 2 }}>
          <div style={{ fontSize: V.dateSize, fontWeight: 650, color: COLORS.text, textShadow: "0 1px 12px rgba(0,0,0,0.25)", letterSpacing: -V.dateSize * 0.01 }}>{m.date}</div>
          <div style={{ fontSize: V.placeSize, fontWeight: 500, color: "rgba(255,255,255,0.72)", marginTop: 4 }}>{m.place}</div>
        </div>
        <div
          style={{
            position: "absolute",
            left: V.sidePad,
            top: V.dateY + 4,
            width: V.dateSize * 1.9,
            height: V.dateSize * 1.9,
            borderRadius: "50%",
            ...glass,
            background: "rgba(60,60,64,0.45)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <ChevronLeft size={V.dateSize * 1.05} />
        </div>
        <div
          style={{
            position: "absolute",
            right: V.sidePad,
            top: V.dateY + 4,
            height: V.dateSize * 1.9,
            padding: `0 ${V.dateSize * 0.75}px`,
            borderRadius: 999,
            ...glass,
            background: "rgba(60,60,64,0.45)",
            display: "flex",
            alignItems: "center",
            fontSize: V.placeSize * 1.05,
            fontWeight: 600,
            color: COLORS.text,
          }}
        >
          Modifier
        </div>
      </div>

      {/* barre du bas : pellicule + outils */}
      <div style={{ position: "absolute", left: 0, top: V.bottomBarY, width: L.W, height: L.H - V.bottomBarY, opacity: ui }}>
        <div style={{ position: "absolute", left: 0, bottom: 0, width: L.W, height: (L.H - V.bottomBarY) * 1.5, background: "linear-gradient(0deg, rgba(0,0,0,0.66) 0%, rgba(0,0,0,0.4) 55%, rgba(0,0,0,0) 100%)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, top: V.stripY - V.bottomBarY, height: V.stripH, overflow: "hidden" }}>
          {MOMENTS.map((mo, i) => (
            <div
              key={i}
              style={{
                position: "absolute",
                left: stripLeft + xs[i],
                top: 0,
                width: widths[i],
                height: V.stripH,
                borderRadius: 6,
                overflow: "hidden",
                opacity: lerp(1, 0.75, Math.min(1, Math.abs(i - pos))),
              }}
            >
              <PhotoContent id={mo.photo} />
            </div>
          ))}
        </div>
        {[
          { x: V.sidePad, el: <ShareIcon size={V.iconSize} /> },
          { x: V.toolbarY ? L.W / 2 - V.iconSize * 1.6 : L.W - V.sidePad - V.iconSize * 4.2, el: <HeartIcon size={V.iconSize} fill={clamp01(fav)} />, pop: fav },
          { x: V.toolbarY ? L.W / 2 + V.iconSize * 0.6 : L.W - V.sidePad - V.iconSize * 2.6, el: <InfoIcon size={V.iconSize} /> },
          { x: L.W - V.sidePad - V.iconSize, el: <TrashIcon size={V.iconSize} /> },
        ].map((ic, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: ic.x,
              top: iconRow - V.bottomBarY,
              transform: ic.pop ? `scale(${1 + 0.3 * Math.sin(Math.PI * clamp01(ic.pop))})` : undefined,
            }}
          >
            {ic.el}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
