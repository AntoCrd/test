import React from "react";
import { AbsoluteFill, Easing } from "remotion";
import { CALENDAR, COLORS, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { clamp01, easeInOut, lerp, lerpScale, POP, prog, spr } from "../lib/anim";

type Month = { year: number; m: number; label: string; offset: number; days: number; rows: number; top: number; height: number };

const monthInfo = (year: number, m: number) => {
  const first = new Date(year, m, 1).getDay();
  const offset = CALENDAR.weekStartsOnMonday ? (first + 6) % 7 : first;
  const days = new Date(year, m + 1, 0).getDate();
  return { year, m, label: CALENDAR.months[m], offset, days, rows: Math.ceil((offset + days) / 7) };
};

const scrollEase = Easing.bezier(0.62, 0, 0.12, 1);
const pinch = Easing.bezier(0.5, 0, 0.1, 1);

/**
 * Fin : on part zoomé sur le 31 décembre (là où la dernière photo s'est refermée),
 * on recule, le calendrier défile jusqu'au 1er janvier de l'année suivante (l'année change en haut),
 * puis on dézoome sur la vue Année avec le grand « 2027 ».
 */
export const EndCalendar: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const T = TIMELINE;
  const c = L.calendar;
  const Y = CALENDAR.year;
  const cellW = (L.W - 2 * c.padX) / 7;
  const titleH = c.monthTitleSize * 1.55;

  // liste : décembre, puis janvier à mars de l'année suivante
  const list: Month[] = [];
  let y = c.listTop;
  for (const [yy, mm] of [[Y, 11], [Y + 1, 0], [Y + 1, 1], [Y + 1, 2]] as const) {
    const mi = monthInfo(yy, mm);
    const height = titleH + mi.rows * c.cellH + c.monthGap;
    list.push({ ...mi, top: y, height });
    y += height;
  }
  const dayCenter = (mo: Month, d: number) => {
    const i = mo.offset + d - 1;
    return { x: c.padX + ((i % 7) + 0.5) * cellW, y: mo.top + titleH + Math.floor(i / 7) * c.cellH + 20 + c.numberSize * 0.6 };
  };

  // défilement décembre -> janvier
  const sc = scrollEase(prog(t, T.newYear, T.newYear + 0.8, (n) => n));
  const S = (list[1].top - list[0].top) * sc;
  const p31 = dayCenter(list[0], list[0].days);
  const p1 = dayCenter(list[1], 1);
  const ringP = easeInOut(prog(t, T.newYear + 0.35, T.newYear + 0.95, (n) => n));
  const ring = { x: lerp(p31.x, p1.x, ringP), y: lerp(p31.y, p1.y, ringP) - S };
  const ringBump = 1 + 0.12 * Math.sin(Math.PI * ringP) - 0.08 * (1 - spr(t, T.newYear + 0.95, fps, POP)) * (ringP >= 1 ? 1 : 0);
  const ringD = c.numberSize * 1.8;

  // caméra : zoomée sur le 31 au départ, puis recul
  const z = 1 - prog(t, T.close + 0.62, T.close + 1.35, easeInOut);
  const cam = { s: lerpScale(1, c.zoom, z), px: lerp(L.W / 2, p31.x, z), py: lerp(L.H / 2, p31.y, z) };

  // l'année en haut roule de 2026 à 2027 quand janvier arrive
  const yr = spr(t, T.newYear + 0.45, fps, { damping: 22, stiffness: 170 });

  // passage à la vue Année
  const yv = pinch(prog(t, T.yearView, T.yearView + 0.75, (n) => n));
  const V = L.year;
  const colW = (L.W - 2 * V.padX - (V.cols - 1) * V.colGap) / V.cols;
  const miniCell = colW / 7;
  const miniH = V.nameSize * 1.5 + 6 * V.rowH;
  const ms = colW / (L.W - 2 * c.padX);
  const janMonth = { x: c.padX, y: list[1].top - S };
  const janMini = { x: V.padX, y: V.top };
  const dx = janMini.x - janMonth.x;
  const dy = janMini.y - janMonth.y;

  const monthView = (
    <AbsoluteFill
      style={{
        transformOrigin: `${janMonth.x}px ${janMonth.y}px`,
        transform: `translate(${dx * yv}px, ${dy * yv}px) scale(${lerpScale(1, ms, yv)})`,
        opacity: 1 - clamp01(yv * 1.6),
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          transformOrigin: "0 0",
          transform: `translate(${L.W / 2}px, ${L.H / 2}px) scale(${cam.s}) translate(${-cam.px}px, ${-cam.py}px)`,
        }}
      >
        <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: -S, width: L.W }}>
            {list.map((mo, k) => (
              <React.Fragment key={k}>
                <div
                  style={{
                    position: "absolute",
                    left: Math.min(c.padX + mo.offset * cellW + cellW / 2 - c.numberSize * 0.45, L.W - c.padX - mo.label.length * c.monthTitleSize * 0.6),
                    top: mo.top,
                    fontSize: c.monthTitleSize,
                    fontWeight: 700,
                    letterSpacing: -c.monthTitleSize * 0.02,
                    color: COLORS.text,
                    whiteSpace: "nowrap",
                  }}
                >
                  {mo.label}
                  {mo.m === 0 && <span style={{ color: COLORS.secondary, fontWeight: 600 }}> {mo.year}</span>}
                </div>
                {Array.from({ length: mo.rows }, (_, r) => (
                  <div
                    key={`s${r}`}
                    style={{
                      position: "absolute",
                      left: r === 0 ? c.padX + mo.offset * cellW : c.padX,
                      right: c.padX,
                      top: mo.top + titleH + r * c.cellH,
                      height: 1.5,
                      background: COLORS.separator,
                    }}
                  />
                ))}
                {Array.from({ length: mo.days }, (_, i) => {
                  const d = i + 1;
                  const pt = dayCenter(mo, d);
                  const col = (mo.offset + i) % 7;
                  const on31 = k === 0 && d === mo.days && ringP < 0.5;
                  const on1 = k === 1 && d === 1 && ringP >= 0.5;
                  return (
                    <div
                      key={d}
                      style={{
                        position: "absolute",
                        left: pt.x - cellW / 2,
                        width: cellW,
                        top: pt.y - c.numberSize * 0.6,
                        height: c.numberSize * 1.2,
                        lineHeight: `${c.numberSize * 1.2}px`,
                        textAlign: "center",
                        fontSize: c.numberSize,
                        fontWeight: on31 || on1 ? 650 : 450,
                        color: on31 || on1 ? "#000" : col >= 5 ? COLORS.secondary : COLORS.text,
                        fontVariantNumeric: "tabular-nums",
                        zIndex: 2,
                      }}
                    >
                      {d}
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
          {/* le rond blanc passe du 31 décembre au 1er janvier */}
          <div
            style={{
              position: "absolute",
              left: ring.x - ringD / 2,
              top: ring.y - ringD / 2,
              width: ringD,
              height: ringD,
              borderRadius: "50%",
              background: COLORS.today,
              transform: `scale(${ringBump})`,
              zIndex: 1,
            }}
          />
        </div>
        {/* barre fixe */}
        <div style={{ position: "absolute", left: 0, top: 0, width: L.W, height: c.listTop - 12, background: COLORS.background, zIndex: 3 }} />
        <div style={{ position: "absolute", left: 0, top: c.listTop - 12, width: L.W, height: 1.5, background: COLORS.separator, zIndex: 3 }} />
        <div
          style={{
            position: "absolute",
            left: c.padX,
            top: c.navY,
            height: c.monthTitleSize * 0.8,
            overflow: "hidden",
            fontSize: c.monthTitleSize * 0.62,
            lineHeight: `${c.monthTitleSize * 0.8}px`,
            fontWeight: 600,
            color: COLORS.text,
            zIndex: 4,
            display: "flex",
          }}
        >
          <span>‹&nbsp;</span>
          <span style={{ position: "relative", display: "inline-block", width: c.monthTitleSize * 1.5 }}>
            <span style={{ position: "absolute", left: 0, transform: `translateY(${-yr * 100}%)`, opacity: 1 - yr }}>{Y}</span>
            <span style={{ position: "absolute", left: 0, transform: `translateY(${(1 - yr) * 100}%)`, opacity: yr }}>{Y + 1}</span>
          </span>
        </div>
        {CALENDAR.weekdays.map((d, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: c.padX + i * cellW,
              width: cellW,
              top: c.weekdayY,
              textAlign: "center",
              fontSize: c.numberSize * 0.5,
              fontWeight: 600,
              color: COLORS.secondary,
              zIndex: 4,
            }}
          >
            {d}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );

  // vue Année
  const yearView =
    yv > 0 ? (
      <AbsoluteFill
        style={{
          transformOrigin: `${janMini.x}px ${janMini.y}px`,
          transform: `translate(${-dx * (1 - yv)}px, ${-dy * (1 - yv)}px) scale(${lerpScale(1 / ms, 1, yv)})`,
          opacity: clamp01((yv - 0.15) * 1.6),
        }}
      >
        <div
          style={{
            position: "absolute",
            left: V.padX,
            top: V.titleY,
            fontSize: V.titleSize,
            lineHeight: 1,
            fontWeight: 800,
            letterSpacing: "-0.03em",
            color: COLORS.text,
            transform: `translateY(${(1 - spr(t, T.yearView + 0.2, fps, { damping: 200, stiffness: 120 })) * 30}px)`,
          }}
        >
          {Y + 1}
        </div>
        <div style={{ position: "absolute", left: V.padX, right: V.padX, top: V.titleY + V.titleSize * 1.15, height: 1.5, background: COLORS.separator }} />
        {CALENDAR.months.map((label, m) => {
          const mi = monthInfo(Y + 1, m);
          const col = m % V.cols;
          const row = Math.floor(m / V.cols);
          const x0 = V.padX + col * (colW + V.colGap);
          const y0 = V.top + row * (miniH + V.rowGap);
          return (
            <div key={m} style={{ position: "absolute", left: x0, top: y0, width: colW, height: miniH }}>
              <div style={{ fontSize: V.nameSize, fontWeight: 700, color: m === 0 ? COLORS.text : COLORS.text, lineHeight: 1 }}>{label}</div>
              {Array.from({ length: mi.days }, (_, i) => {
                const d = i + 1;
                const k = mi.offset + i;
                const cx = (k % 7) * miniCell;
                const cy = V.nameSize * 1.5 + Math.floor(k / 7) * V.rowH;
                const today = m === 0 && d === 1;
                return (
                  <div
                    key={d}
                    style={{
                      position: "absolute",
                      left: cx,
                      top: cy,
                      width: miniCell,
                      height: V.rowH,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {today && (
                      <div
                        style={{
                          position: "absolute",
                          width: V.rowH * 0.92,
                          height: V.rowH * 0.92,
                          borderRadius: "50%",
                          background: COLORS.today,
                        }}
                      />
                    )}
                    <span
                      style={{
                        position: "relative",
                        fontSize: V.numSize,
                        fontWeight: today ? 700 : 500,
                        color: today ? "#000" : COLORS.text,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {d}
                    </span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </AbsoluteFill>
    ) : null;

  return (
    <AbsoluteFill style={{ background: COLORS.background }}>
      {yv < 1 && monthView}
      {yearView}
    </AbsoluteFill>
  );
};
