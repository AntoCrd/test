import React from "react";
import { AbsoluteFill, Easing, Img } from "remotion";
import { CALENDAR, COLORS, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { calGeometry, dayKey, thumbUrl } from "../components/CalendarSheet";
import { clamp01, lerp, lerpScale, POP, prog, spr } from "../lib/anim";
import { DAYS_WITH_PHOTO } from "../media.generated";

const HAS_PHOTO = new Set(DAYS_WITH_PHOTO);
const pull = Easing.bezier(0.6, 0, 0.12, 1);
const plunge = Easing.bezier(0.7, 0, 0.2, 1);

const info = (year: number, m: number) => {
  const first = new Date(year, m, 1).getDay();
  return { offset: CALENDAR.weekStartsOnMonday ? (first + 6) % 7 : first, days: new Date(year, m + 1, 0).getDate() };
};

/**
 * Fin : on part du rond du 31 décembre, on recule jusqu'à la vue Année 2026 remplie de photos.
 * À minuit, elles s'effacent de janvier à décembre : 2027, vide, avec le 1er janvier en blanc.
 * Puis on plonge sur ce 1er janvier, dont le rond s'ouvre sur l'écran verrouillé (LockScreen).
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
  const s = dive > 0 ? lerpScale(1, s0, dive) : lerpScale(s0, 1, back);
  const px = dive > 0 ? lerp(L.W / 2, p1.x, dive) : lerp(p31.x, L.W / 2, back);
  const py = dive > 0 ? lerp(L.H / 2, p1.y, dive) : lerp(p31.y, L.H / 2, back);

  const roll = spr(t, T.newYear, fps, { damping: 22, stiffness: 150 });
  // la vague qui efface 2026, de janvier à décembre
  const wave = (m: number) => prog(t, T.newYear + m * 0.035, T.newYear + m * 0.035 + 0.35, Easing.bezier(0.5, 0, 0.3, 1));
  const ring31 = 1 - prog(t, T.newYear - 0.02, T.newYear + 0.22);
  const ring1 = spr(t, T.newYear + 0.22, fps, POP);

  const num = (year: number, m: number, d: number, on: number, photo: boolean) => {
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
          color: on > 0.5 ? "#000" : COLORS.text,
          textShadow: photo && on < 0.5 ? "0 1px 4px rgba(0,0,0,0.7)" : undefined,
          fontVariantNumeric: "tabular-nums",
        }}
      >
        {d}
      </span>
    );
  };
  const disc = (c: { x: number; y: number }, p: number) => (
    <div
      style={{ position: "absolute", left: c.x - ringD / 2, top: c.y - ringD / 2, width: ringD, height: ringD, borderRadius: "50%", background: COLORS.today, transform: `scale(${p})` }}
    />
  );

  return (
    <AbsoluteFill style={{ background: COLORS.background }}>
      <div style={{ position: "absolute", inset: 0, transformOrigin: "0 0", transform: `translate(${L.W / 2}px, ${L.H / 2}px) scale(${s}) translate(${-px}px, ${-py}px)` }}>
        <div style={{ opacity: clamp01(1 - dive * 3), position: "absolute", left: V.padX, top: V.titleY, height: V.titleSize * 1.05, width: L.W, overflow: "hidden", fontSize: V.titleSize, lineHeight: 1.05, fontWeight: 800, letterSpacing: "-0.03em", color: COLORS.text }}>
          <span style={{ position: "absolute", left: 0, transform: `translateY(${-roll * 100}%)` }}>{Y}</span>
          <span style={{ position: "absolute", left: 0, transform: `translateY(${(1 - roll) * 100}%)` }}>{Y + 1}</span>
        </div>
        <div style={{ position: "absolute", left: V.padX, right: V.padX, top: V.titleY + V.titleSize * 1.2, height: 1.5, background: COLORS.separator, opacity: clamp01(1 - dive * 3) }} />
        {CALENDAR.months.map((label, m) => {
          const o = origin(m);
          const w = wave(m);
          const a = info(Y, m);
          const b = info(Y + 1, m);
          return (
            <React.Fragment key={m}>
              <div style={{ position: "absolute", left: o.x, top: o.y, fontSize: V.nameSize, fontWeight: 700, color: COLORS.text, lineHeight: 1 }}>{label}</div>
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
                  {m === 0 && disc(p1, ring1)}
                  {Array.from({ length: b.days }, (_, i) => num(Y + 1, m, i + 1, m === 0 && i === 0 ? ring1 : 0, false))}
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
