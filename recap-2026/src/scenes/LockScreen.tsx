import React from "react";
import { AbsoluteFill, Easing } from "remotion";
import { COLORS, LOCK, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { calGeometry } from "../components/CalendarSheet";
import { Media } from "../components/Media";
import { lerp, prog, spr } from "../lib/anim";
import { SHOTS } from "../lib/story";

/**
 * Dernière image, en miroir du début : le rond blanc du 1er janvier s'ouvre sur l'écran verrouillé, à 00:00.
 * Une notification du calendrier arrive, puis l'écran s'éteint : l'heure reste un instant, et noir.
 */
export const LockScreen: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const T = TIMELINE;
  const K = L.lock;
  const u = K.u;
  const shot = SHOTS[SHOTS.length - 1];
  const r0 = (calGeometry(L).ringD * L.calendar.zoom) / 2;
  const big = Math.hypot(L.W, L.H) / 2 + 10;
  const open = Easing.bezier(0.6, 0, 0.2, 1)(prog(t, T.wake, T.wake + 0.6, (n) => n));
  const white = 1 - prog(t, T.wake, T.wake + 0.25);
  const note = spr(t, T.notif, fps, { damping: 21, stiffness: 190 });
  const noteIn = prog(t, T.notif, T.notif + 0.16);
  // extinction : le fond part d'abord, l'heure reste allumée un instant (écran toujours actif)
  const dark = prog(t, T.off, T.off + 0.28);
  const ui = lerp(1, 0.42, dark) * (1 - prog(t, T.off + 0.75, T.off + 1.2, (n) => n));
  const N = LOCK.notification;
  const center: React.CSSProperties = { position: "absolute", left: 0, width: L.W, textAlign: "center", color: COLORS.text, whiteSpace: "nowrap" };
  return (
    <AbsoluteFill style={{ clipPath: open < 1 ? `circle(${lerp(r0, big, open)}px at 50% 50%)` : undefined, background: "#000" }}>
      <AbsoluteFill style={{ opacity: 1 - dark }}>
        <Media shot={shot.step} W={L.W} H={L.H} from={shot.start} />
      </AbsoluteFill>
      <div style={{ ...center, top: K.dateY, fontSize: K.dateSize, fontWeight: 600, letterSpacing: "-0.01em", opacity: 0.95 * ui }}>{LOCK.date}</div>
      <div style={{ ...center, left: -K.clockSize * 0.0225, top: K.clockY, fontSize: K.clockSize, lineHeight: 1.08, fontWeight: 600, letterSpacing: "-0.045em", fontVariantNumeric: "tabular-nums", opacity: 0.96 * ui }}>
        {LOCK.time.split(":")[0]}
        <span style={{ position: "relative", top: "-0.075em" }}>:</span>
        {LOCK.time.split(":")[1]}
      </div>
      {note > 0 && dark < 1 && (
        <div
          style={{
            position: "absolute",
            left: (L.W - K.notifW) / 2,
            top: K.notifY,
            width: K.notifW,
            height: 196 * u,
            borderRadius: 58 * u,
            background: "rgba(120,122,140,0.34)",
            boxShadow: "inset 0 0 0 1.5px rgba(255,255,255,0.16), 0 20px 60px rgba(0,0,0,0.25)",
            backdropFilter: "blur(38px) saturate(1.4)",
            opacity: noteIn * (1 - dark),
            transform: `translateY(${(1 - note) * 120}px) scale(${0.92 + 0.08 * note})`,
            display: "flex",
            alignItems: "center",
            padding: `0 ${44 * u}px 0 ${36 * u}px`,
            boxSizing: "border-box",
            color: COLORS.text,
          }}
        >
          <div style={{ width: 116 * u, height: 116 * u, borderRadius: 28 * u, background: "#fff", color: "#000", flexShrink: 0, textAlign: "center" }}>
            <div style={{ fontSize: 23 * u, fontWeight: 700, letterSpacing: "0.04em", color: COLORS.secondary, lineHeight: 1, paddingTop: 15 * u }}>{N.weekday}</div>
            <div style={{ fontSize: 68 * u, fontWeight: 500, lineHeight: 1, marginTop: 3 * u }}>{N.day}</div>
          </div>
          <div style={{ marginLeft: 32 * u, flex: 1 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
              <span style={{ fontSize: 46 * u, fontWeight: 700, letterSpacing: "-0.015em" }}>{N.title}</span>
              <span style={{ fontSize: 34 * u, fontWeight: 450, opacity: 0.62 }}>{N.when}</span>
            </div>
            <div style={{ fontSize: 42 * u, fontWeight: 450, marginTop: 4 * u, opacity: 0.92 }}>{N.text}</div>
          </div>
        </div>
      )}
      {white > 0 && <AbsoluteFill style={{ background: COLORS.today, opacity: white }} />}
    </AbsoluteFill>
  );
};
