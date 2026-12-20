import React from "react";
import { AbsoluteFill } from "remotion";
import { COLORS, LOCKSCREEN, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { PhotoContent } from "../components/Photo";
import { Camera, Flashlight, Padlock } from "../components/Icons";
import { clamp01, easeInOut, prog, spr } from "../lib/anim";

const glassBtn: React.CSSProperties = {
  background: "rgba(40,40,44,0.5)",
  backdropFilter: "blur(30px)",
  WebkitBackdropFilter: "blur(30px)",
  borderRadius: "50%",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
};

/** Un caractère de l'horloge qui roule vers le haut quand il change. */
const RollChar: React.FC<{ from: string; to: string; p: number; size: number }> = ({ from, to, p, size }) => {
  const w = from === ":" ? size * 0.3 : size * 0.6;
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
        filter: o > 0.02 && o < 0.98 ? `blur(${(1 - o) * 0.05}em)` : undefined,
      }}
    >
      {ch}
    </div>
  );
  return (
    <div style={{ position: "relative", width: w, height: size * 1.15, overflow: "hidden" }}>
      {from === to ? one(from, 0, 1) : (
        <>
          {one(from, -0.75 * p, 1 - p)}
          {one(to, 0.75 * (1 - p), p)}
        </>
      )}
    </div>
  );
};

/** Écran de verrouillage : 23:59 -> 00:00, puis déverrouillage vers le début de la vidéo. */
export const Lock: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const K = L.lock;
  const t0 = TIMELINE.lock;
  const ny = TIMELINE.newYear;
  const o = TIMELINE.outro;
  const uiIn = spr(t, t0 + 0.72, fps, { damping: 200, stiffness: 90 });
  const unlockLock = spr(t, o, fps, { damping: 16, stiffness: 180 });
  const uiOut = prog(t, o + 0.2, o + 0.75, easeInOut);
  const wpOut = prog(t, o + 0.3, o + 1.05, easeInOut);
  const kb = prog(t, t0 + 0.7, o, (n) => n);

  const before = LOCKSCREEN.before.time.split("");
  const after = LOCKSCREEN.after.time.split("");
  // le changement part des minutes, comme un compteur
  const n = before.length;
  const pFor = (i: number) => spr(t, ny + (n - 1 - i) * 0.07, fps, { damping: 20, stiffness: 150 });
  const dateP = spr(t, ny + 0.2, fps, { damping: 24, stiffness: 140 });

  const uiStyle: React.CSSProperties = {
    opacity: clamp01(uiIn * 1.2) * (1 - uiOut),
    transform: `translateY(${(1 - uiIn) * 30 - uiOut * L.H * 0.18}px)`,
    filter: uiIn < 0.98 || uiOut > 0.02 ? `blur(${(1 - clamp01(uiIn)) * 14 + uiOut * 16}px)` : undefined,
  };

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {/* fond d'écran */}
      <AbsoluteFill
        style={{
          transform: `scale(${(1 + 0.035 * kb) * (1 + 0.14 * wpOut)})`,
          opacity: 1 - wpOut,
          filter: wpOut > 0 ? `blur(${wpOut * 24}px)` : undefined,
        }}
      >
        <PhotoContent id={LOCKSCREEN.wallpaper} large />
        {/* voile discret pour la lisibilité de l'heure */}
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.12) 42%, rgba(0,0,0,0) 60%, rgba(0,0,0,0.18) 100%)", opacity: uiIn }} />
      </AbsoluteFill>

      <AbsoluteFill style={uiStyle}>
        <div style={{ position: "absolute", left: 0, width: L.W, top: K.dateY - K.dateSize * 1.7, display: "flex", justifyContent: "center" }}>
          <Padlock size={K.dateSize * 0.95} open={clamp01(unlockLock)} />
        </div>
        {/* date */}
        <div style={{ position: "absolute", left: 0, width: L.W, top: K.dateY, height: K.dateSize * 1.3, textAlign: "center", fontSize: K.dateSize, fontWeight: 600, color: "rgba(255,255,255,0.92)" }}>
          {[
            { s: LOCKSCREEN.before.date, op: 1 - dateP, y: -dateP * 0.6 },
            { s: LOCKSCREEN.after.date, op: dateP, y: (1 - dateP) * 0.6 },
          ].map((d, i) =>
            d.op > 0.001 ? (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: 0,
                  width: L.W,
                  opacity: clamp01(d.op),
                  transform: `translateY(${d.y}em)`,
                  filter: d.op < 0.98 ? `blur(${(1 - clamp01(d.op)) * 10}px)` : undefined,
                }}
              >
                {d.s}
              </div>
            ) : null,
          )}
        </div>
        {/* horloge */}
        <div
          style={{
            position: "absolute",
            left: 0,
            width: L.W,
            top: K.clockY,
            display: "flex",
            justifyContent: "center",
            fontSize: K.clockSize,
            fontWeight: 700,
            lineHeight: `${K.clockSize * 1.15}px`,
            letterSpacing: -K.clockSize * 0.02,
            color: "rgba(255,255,255,0.96)",
            fontVariantNumeric: "tabular-nums",
            textShadow: "0 2px 30px rgba(0,0,0,0.15)",
          }}
        >
          {before.map((ch, i) => (
            <RollChar key={i} from={ch} to={after[i] ?? ch} p={clamp01(pFor(i))} size={K.clockSize} />
          ))}
        </div>
        {/* boutons et barre d'accueil (iPhone) */}
        {K.buttonsY !== null && (
          <>
            <div style={{ ...glassBtn, position: "absolute", left: 96, top: K.buttonsY, width: K.buttonSize, height: K.buttonSize }}>
              <Flashlight size={K.buttonSize * 0.44} />
            </div>
            <div style={{ ...glassBtn, position: "absolute", right: 96, top: K.buttonsY, width: K.buttonSize, height: K.buttonSize }}>
              <Camera size={K.buttonSize * 0.46} />
            </div>
          </>
        )}
        {K.homeY !== null && (
          <div style={{ position: "absolute", left: L.W / 2 - 140, top: K.homeY - uiOut * 120, width: 280, height: 10, borderRadius: 5, background: COLORS.text, opacity: 0.9 }} />
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Opacité du retour au calendrier (boucle). */
export const loopProgress = (t: number) => prog(t, TIMELINE.outro + 0.45, TIMELINE.outro + 1.15, easeInOut);
