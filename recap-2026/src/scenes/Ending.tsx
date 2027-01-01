import React from "react";
import { AbsoluteFill, Easing, Img } from "remotion";
import { CALENDAR, COLORS, ENDING, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { calGeometry, dayKey, thumbUrl } from "../components/CalendarSheet";
import { clamp01, lerp, lerpScale, POP, prog, spr } from "../lib/anim";
import { dayAt } from "../lib/story";
import { DAYS_WITH_PHOTO } from "../media.generated";

const HAS_PHOTO = new Set(DAYS_WITH_PHOTO);
const pull = Easing.bezier(0.6, 0, 0.12, 1);
const plunge = Easing.bezier(0.7, 0, 0.2, 1);
const widen = Easing.bezier(0.55, 0, 0.2, 1);

/** Le rond glisse d'un jour au suivant ; au bout de la semaine, il reprend à la ligne sans traverser l'écran. */
const slide = (a: { x: number; y: number }, b: { x: number; y: number }, p: number) => (a.y === b.y ? { x: lerp(a.x, b.x, p), y: a.y } : p < 0.5 ? a : b);

const EMPTY = "#5A5A5F"; // jours de 2027 pas encore allumés

const info = (year: number, m: number) => {
  const first = new Date(year, m, 1).getDay();
  return { offset: CALENDAR.weekStartsOnMonday ? (first + 6) % 7 : first, days: new Date(year, m + 1, 0).getDate(), before: Math.round((Date.UTC(year, m, 1) - Date.UTC(year, 0, 1)) / 864e5) };
};

/**
 * Fin : on part du rond du 31 décembre, on recule jusqu'à la vue Année 2026 remplie de photos.
 * À minuit, elles s'effacent de janvier à décembre : 2027, vide, avec le 1er janvier en blanc.
 * Puis on plonge dans janvier : les jours s'allument un par un jusqu'à remplir l'année ("days"), ou s'ouvre sur l'écran verrouillé ("lock").
 */
export const Ending: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const T = TIMELINE;
  const V = L.year;
  const Y = CALENDAR.year;
  const colW = (L.W - 2 * V.padX - (V.cols - 1) * V.colGap) / V.cols;
  const cell = colW / 7;
  const head = V.nameSize * 1.6;
  const monthH = head + 6 * V.rowH;
  const origin = (m: number) => ({ x: V.padX + (m % V.cols) * (colW + V.colGap), y: V.top + Math.floor(m / V.cols) * (monthH + V.rowGap) });
  const center = (year: number, m: number, d: number) => {
    const k = info(year, m).offset + d - 1;
    const o = origin(m);
    return { x: o.x + ((k % 7) + 0.5) * cell, y: o.y + head + (Math.floor(k / 7) + 0.5) * V.rowH };
  };
  const ringD = Math.min(V.rowH * 0.96, cell * 1.04);

  // caméra : collée au 31 décembre (même taille que le rond qui vient de se fermer), puis recul
  const p31 = center(Y, 11, 31);
  const s0 = (calGeometry(L).ringD * L.calendar.zoom) / ringD;
  const back = pull(prog(t, T.close + 0.6, T.close + 1.45, (n) => n));
  const dive = plunge(prog(t, T.wake - 2 * T.beat, T.wake - 0.02, (n) => n));
  const p1 = center(Y + 1, 0, 1);
  const days = ENDING === "days";
  // fin "days" : janvier seul, centré, aussi grand que possible
  const o1 = origin(0);
  const s1 = Math.min((L.W - 2 * L.calendar.padX) / colW, (L.H - 500) / monthH);
  const aim = days ? { x: o1.x + colW / 2, y: o1.y + (head + 5 * V.rowH) / 2, s: s1 } : { ...p1, s: s0 };
  const now = dayAt(t); // jour (1 à 365) où se trouve le rond, pendant la fin "days"
  const at = days ? (now.p < 0.5 ? now.from : now.to) : 1;
  // fin "days" : la caméra recule pendant que les jours s'allument, jusqu'à voir toute l'année
  const wide = days ? widen(prog(t, T.wake + 3 * T.beat, T.wake + 6.6 * T.beat, (n) => n)) : 0;
  const dived = dive * (1 - wide);
  const s = dive > 0 ? lerpScale(1, aim.s, dived) : lerpScale(s0, 1, back);
  const px = dive > 0 ? lerp(L.W / 2, aim.x, dived) : lerp(p31.x, L.W / 2, back);
  const py = dive > 0 ? lerp(L.H / 2, aim.y, dived) : lerp(p31.y, L.H / 2, back);

  const roll = spr(t, T.newYear, fps, { damping: 22, stiffness: 150 });
  // la vague qui efface 2026, de janvier à décembre
  const wave = (m: number) => prog(t, T.newYear + m * 0.035, T.newYear + m * 0.035 + 0.35, Easing.bezier(0.5, 0, 0.3, 1));
  const ring31 = 1 - prog(t, T.newYear - 0.02, T.newYear + 0.22);
  const ring1 = spr(t, T.newYear + 0.22, fps, POP);

  const num = (year: number, m: number, d: number, on: number, photo: boolean, empty = false) => {
    const c = center(year, m, d);
    return (
      <span
        key={`${year}-${d}`}
        style={{
          position: "absolute",
          left: c.x - cell / 2,
          top: c.y - V.rowH / 2,
          width: cell,
          height: V.rowH,
          lineHeight: `${V.rowH}px`,
          textAlign: "center",
          fontSize: V.numSize,
          fontWeight: on > 0.5 || photo ? 700 : 500,
          color: on > 0.5 ? "#000" : empty ? EMPTY : COLORS.text,
          textShadow: photo && on < 0.5 ? "0 1px 4px rgba(0,0,0,0.7)" : undefined,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {d}
      </span>
    );
  };
  /** invert : posé sur les chiffres, il les passe en noir là où il les recouvre. */
  const disc = (c: { x: number; y: number }, p: number, invert = false) => (
    <div
      style={{ position: "absolute", left: c.x - ringD / 2, top: c.y - ringD / 2, width: ringD, height: ringD, borderRadius: "50%", background: COLORS.today, transform: `scale(${p})`, mixBlendMode: invert ? "difference" : undefined }}
    />
  );

  return (
    <AbsoluteFill style={{ background: COLORS.background }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "0 0", transform: `translate(${L.W / 2}px, ${L.H / 2}px) scale(${s}) translate(${-px}px, ${-py}px)` }}>
        <div style={{ opacity: clamp01(1 - dived * 3), position: "absolute", left: V.padX, top: V.titleY, height: V.titleSize * 1.05, width: L.W, overflow: "hidden", fontSize: V.titleSize, lineHeight: 1.05, fontWeight: 800, letterSpacing: "-0.03em", color: COLORS.text }}>
          <span style={{ position: "absolute", left: 0, transform: `translateY(${-roll * 100}%)` }}>{Y}</span>
          <span style={{ position: "absolute", left: 0, transform: `translateY(${(1 - roll) * 100}%)` }}>{Y + 1}</span>
        </div>
        <div style={{ position: "absolute", left: V.padX, right: V.padX, top: V.titleY + V.titleSize * 1.2, height: 1.5, background: COLORS.separator, opacity: clamp01(1 - dived * 3) }} />
        {CALENDAR.months.map((label, m) => {
          const o = origin(m);
          const w = wave(m);
          const a = info(Y, m);
          const b = info(Y + 1, m);
          return (
            <React.Fragment key={m}>
              <div style={{ position: "absolute", left: o.x, top: o.y, fontSize: V.nameSize, fontWeight: 700, color: days && w > 0.5 && at <= b.before ? EMPTY : COLORS.text, lineHeight: 1 }}>{label}</div>
              {w < 1 && (
                <div style={{ opacity: 1 - clamp01(w * 1.2) }}>
                  {Array.from({ length: a.days }, (_, i) => {
                    const d = i + 1;
                    const c = center(Y, m, d);
                    const key = dayKey(m, d);
                    const has = HAS_PHOTO.has(key);
                    const last = m === 11 && d === 31;
                    return (
                      <React.Fragment key={d}>
                        {has && (
                          <Img
                            src={thumbUrl(key)}
                            style={{
                              position: "absolute",
                              left: c.x - cell * 0.47,
                              top: c.y - V.rowH * 0.47,
                              width: cell * 0.94,
                              height: V.rowH * 0.94,
                              objectFit: "cover",
                              borderRadius: V.rowH * 0.2,
                              transform: `scale(${1 - w})`,
                            }}
                          />
                        )}
                        {last && disc(c, ring31)}
                        {!has && num(Y, m, d, last ? ring31 : 0, false)}
                      </React.Fragment>
                    );
                  })}
                </div>
              )}
              {w > 0 && (
                <div style={{ opacity: clamp01(w * 1.4 - 0.4) }}>
                  {!days && m === 0 && disc(p1, ring1)}
                  {Array.from({ length: b.days }, (_, i) => num(Y + 1, m, i + 1, !days && b.before + i + 1 === 1 ? ring1 : 0, false, days && b.before + i + 1 > at))}
                  {days && at > b.before && at <= b.before + b.days && disc(slide(center(Y + 1, m, Math.max(1, now.from - b.before)), center(Y + 1, m, Math.max(1, now.to - b.before)), now.p), ring1, true)}
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
