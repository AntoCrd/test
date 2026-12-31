import React from "react";
import { AbsoluteFill, Easing, staticFile } from "remotion";
import { CalendarJump, COLORS, LETTERBOX, Shot, TIMELINE } from "../config";
import type { Layout, Rect } from "../layout";
import { CalendarSheet, calGeometry, parseDay } from "../components/CalendarSheet";
import { Media } from "../components/Media";
import { ScreenShot } from "../components/ScreenShot";
import { MEDIA } from "../media.generated";
import { clamp01, easeInOut, easeOut, lerp, lerpRect, lerpScale, prog, spr } from "../lib/anim";
import { DIVE, jumpAfter, jumpBefore, JUMPS, nextShot, playFrom, playTo, SHOTS, startOf, SHRINK, Timed } from "../lib/story";

const tuck = Easing.bezier(0.5, 0, 0.15, 1);
const plunge = Easing.bezier(0.7, 0, 0.2, 1);
const scrollEase = Easing.bezier(0.6, 0, 0.15, 1);
const CAM_Z = 2.6; // zoom du calendrier quand on est tout près d'un jour

/** Le cadre de l'image à l'instant t, entre les bandes cinéma. */
const frameRect = (L: Layout, t: number): Rect => {
  const max = L.W > L.H ? LETTERBOX.horizontal : LETTERBOX.vertical;
  const open = startOf(LETTERBOX.openAt);
  const close = startOf(LETTERBOX.closeAt);
  const b = max * (1 - prog(t, open - 0.02, open + 0.45, easeOut) + prog(t, close - 0.1, close + 0.9, easeInOut));
  return { x: 0, y: b, w: L.W, h: L.H - 2 * b };
};

/** Position du calendrier et de la caméra pendant un passage par le calendrier. */
const jumpState = (L: Layout, x: Timed<CalendarJump>, t: number) => {
  const c = L.calendar;
  const g = calGeometry(L);
  const a = parseDay(x.step.from);
  const b = parseDay(x.step.to);
  const ra = g.thumb(a.m, a.d);
  const rb = g.thumb(b.m, b.d);
  // la rangée visée est placée un peu au-dessus du milieu de l'écran
  const target = L.H * 0.5;
  const clampS = (s: number) => Math.max(0, Math.min(s, g.months[11].top + g.months[11].height - L.H * 0.86));
  const Sa = clampS(ra.y + ra.h / 2 - target);
  const Sb = clampS(rb.y + rb.h / 2 - target);
  const scrollP = (tt: number) => scrollEase(prog(tt, x.start + SHRINK * 0.55, x.end - DIVE * 0.72, (n) => n));
  const S = lerp(Sa, Sb, scrollP(t));
  const speed = Math.abs(lerp(Sa, Sb, scrollP(t + 1 / 120)) - lerp(Sa, Sb, scrollP(t - 1 / 120)));
  const out = tuck(prog(t, x.start, x.start + SHRINK, (n) => n));
  const into = plunge(prog(t, x.end - DIVE, x.end, (n) => n));
  const ca = { x: ra.x + ra.w / 2, y: ra.y + ra.h / 2 - S };
  const cb = { x: rb.x + rb.w / 2, y: rb.y + rb.h / 2 - S };
  const near = into > 0 ? into : 1 - out;
  const day = into > 0 ? cb : ca;
  const s = lerpScale(1, CAM_Z, near);
  // le jour visé glisse vers le centre de l'écran pendant qu'on s'en approche
  const cam = { s, px: lerp(L.W / 2, day.x, near), py: lerp(L.H / 2, day.y, near) };
  const project = (r: Rect): Rect => ({ x: L.W / 2 + (r.x - cam.px) * s, y: L.H / 2 + (r.y - S - cam.py) * s, w: r.w * s, h: r.h * s });
  return { S, blur: Math.min(c.numberSize * 0.2, speed * 0.1), cam, out, into, cellA: project(ra), cellB: project(rb), radius: c.cellH * 0.12 * s };
};

const Framed: React.FC<{ L: Layout; r: Rect; radius: number; dim: number; shot: Shot; t: number; from: number; to: number }> = ({ r, radius, dim, shot, t, from, to }) => (
  <div style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: radius, overflow: "hidden", filter: dim > 0.01 ? `brightness(${1 - 0.18 * dim})` : undefined }}>
    <Media shot={shot} W={r.w} H={r.h} t={t} from={from} to={to} />
  </div>
);

/** L'histoire : les plans, et les passages par le calendrier entre les chapitres. */
export const Story: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const T = TIMELINE;
  const full = frameRect(L, t);
  const jump = JUMPS.find((x) => t >= x.start && t < x.end);

  if (jump) {
    const st = jumpState(L, jump, t);
    const before = SHOTS.find((x) => jumpAfter(x) === jump);
    const after = SHOTS.find((x) => jumpBefore(x) === jump);
    // le jour garde la photo qui vient de s'y ranger
    const src = before ? MEDIA[before.step.id].src : "";
    const swap = src.endsWith(".jpg") ? { key: jump.step.from, src: staticFile(src) } : undefined;
    const aim = spr(t, jump.end - DIVE - 0.22, fps, { damping: 20, stiffness: 260 });
    return (
      <AbsoluteFill style={{ background: COLORS.background }}>
        <div
          style={{
            position: "absolute",
            inset: 0,
            transformOrigin: "0 0",
            transform: `translate(${L.W / 2}px, ${L.H / 2}px) scale(${st.cam.s}) translate(${-st.cam.px}px, ${-st.cam.py}px)`,
          }}
        >
          <CalendarSheet L={L} S={st.S} blur={st.blur} photos aim={{ key: jump.step.to, p: aim }} swap={swap} />
        </div>
        {before && st.out < 1 && (
          <Framed L={L} r={lerpRect(full, st.cellA, st.out)} radius={st.radius * clamp01(st.out * 4)} dim={st.out} shot={before.step} t={t} from={playFrom(before)} to={playTo(before)} />
        )}
        {after && st.into > 0 && (
          <Framed L={L} r={lerpRect(st.cellB, full, st.into)} radius={st.radius * clamp01((1 - st.into) * 4)} dim={1 - st.into} shot={after.step} t={t} from={playFrom(after)} to={playTo(after)} />
        )}
      </AbsoluteFill>
    );
  }

  const cur = SHOTS.find((x) => t >= x.start && t < x.end) ?? SHOTS[t < T.open ? 0 : SHOTS.length - 1];
  const next = cur.step.screen ? nextShot(cur) : null;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <div key={cur.k} style={{ position: "absolute", left: full.x, top: full.y, width: full.w, height: full.h, overflow: "hidden" }}>
        {next ? (
          <ScreenShot shot={cur.step} next={{ shot: next.step, from: playFrom(next), to: playTo(next) }} W={full.w} H={full.h} t={t} start={cur.start} end={cur.end} />
        ) : (
          <Media shot={cur.step} W={full.w} H={full.h} t={t} from={playFrom(cur)} to={playTo(cur)} />
        )}
      </div>
    </AbsoluteFill>
  );
};

/** Le film apparaît dans le rond blanc du 31 décembre, et s'y referme à la fin. */
export const StoryInRing: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const T = TIMELINE;
  const g = calGeometry(L);
  const r0 = (g.ringD * L.calendar.zoom) / 2;
  const big = Math.hypot(L.W, L.H) / 2 + 10;
  const open = Easing.bezier(0.6, 0, 0.2, 1)(prog(t, T.open, T.open + 0.6, (n) => n));
  const close = Easing.bezier(0.55, 0, 0.2, 1)(prog(t, T.close, T.close + 0.6, (n) => n));
  const R = close > 0 ? lerp(big, r0, close) : lerp(r0, big, open);
  const white = close > 0 ? prog(t, T.close + 0.3, T.close + 0.58) : 1 - prog(t, T.open, T.open + 0.25);
  return (
    <AbsoluteFill style={{ clipPath: open < 1 || close > 0 ? `circle(${R}px at 50% 50%)` : undefined }}>
      <Story L={L} t={t} fps={fps} />
      {white > 0 && <AbsoluteFill style={{ background: COLORS.today, opacity: white }} />}
    </AbsoluteFill>
  );
};
