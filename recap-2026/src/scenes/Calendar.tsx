import React from "react";
import { AbsoluteFill, Easing } from "remotion";
import { CALENDAR, COLORS, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { easeInOut, lerp, lerpScale, POP, prog, spr } from "../lib/anim";

const scrollEase = Easing.bezier(0.62, 0, 0.12, 1);
const SCROLL_START = 0.35;
const SCROLL_END = 2.55;

/** Géométrie de la liste des 12 mois (coordonnées avant défilement). */
export const calGeometry = (L: Layout, year: number = CALENDAR.year) => {
  const c = L.calendar;
  const cellW = (L.W - 2 * c.padX) / 7;
  const titleH = c.monthTitleSize * 1.55;
  const months = CALENDAR.months.map((label, m) => {
    const first = new Date(year, m, 1).getDay();
    const offset = CALENDAR.weekStartsOnMonday ? (first + 6) % 7 : first;
    const days = new Date(year, m + 1, 0).getDate();
    const rows = Math.ceil((offset + days) / 7);
    return { label, offset, days, rows, height: titleH + rows * c.cellH + c.monthGap, top: 0 };
  });
  let y = c.listTop;
  for (const mo of months) {
    mo.top = y;
    y += mo.height;
  }
  const dayCenter = (m: number, d: number) => {
    const mo = months[m];
    const i = mo.offset + d - 1;
    return { x: c.padX + ((i % 7) + 0.5) * cellW, y: mo.top + titleH + Math.floor(i / 7) * c.cellH + 20 + c.numberSize * 0.6 };
  };
  const scrollEnd = months[11].top - c.listTop;
  const ringD = c.numberSize * 1.8;
  return { cellW, titleH, months, dayCenter, scrollEnd, ringD };
};

const scrollAt = (L: Layout, t: number) => calGeometry(L).scrollEnd * prog(t, SCROLL_START, SCROLL_END, scrollEase);

/**
 * Calendrier iOS sombre.
 * Ouverture : défile de janvier au 31 décembre, puis zoom sur le 31.
 * Fin (`ending`) : l'année suivante, on part zoomé sur le 1er janvier et on recule.
 */
export const Calendar: React.FC<{ L: Layout; t: number; fps: number; ending?: boolean }> = ({ L, t, fps, ending = false }) => {
  const c = L.calendar;
  const year = ending ? CALENDAR.year + 1 : CALENDAR.year;
  const g = calGeometry(L, year);
  const S = ending ? 0 : scrollAt(L, t);
  // flou de mouvement vertical proportionnel à la vitesse de défilement
  const perFrame = ending ? 0 : Math.abs(scrollAt(L, t + 0.5 / fps) - scrollAt(L, t - 0.5 / fps));
  const motionBlur = Math.min(c.numberSize * 0.2, perFrame * 0.1);

  const target = ending ? g.dayCenter(0, 1) : g.dayCenter(11, g.months[11].days);
  const targetScreen = { x: target.x, y: target.y - (ending ? 0 : g.scrollEnd) };
  const z = ending
    ? 1 - prog(t, TIMELINE.close + 0.55, TIMELINE.close + 2.1, easeInOut)
    : prog(t, SCROLL_END + 0.15, TIMELINE.open + 0.05, easeInOut);
  const cam = { s: lerpScale(1, c.zoom, z), px: lerp(L.W / 2, targetScreen.x, z), py: lerp(L.H / 2, targetScreen.y, z) };
  const today = ending ? 1 - prog(t, TIMELINE.end - 1.35, TIMELINE.end - 0.85, easeInOut) : spr(t, SCROLL_END - 0.05, fps, POP);
  const fade = ending ? 0 : prog(t, TIMELINE.open + 0.55, TIMELINE.open + 0.8);
  const filterId = `vblur-${L.W}`;

  return (
    <AbsoluteFill style={{ background: COLORS.background, opacity: 1 - fade, filter: fade > 0 ? `blur(${fade * 10}px)` : undefined }}>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id={filterId} x="0" y="-10%" width="100%" height="120%">
          <feGaussianBlur stdDeviation={`0 ${motionBlur.toFixed(2)}`} />
        </filter>
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transformOrigin: "0 0",
          transform: `translate(${L.W / 2}px, ${L.H / 2}px) scale(${cam.s}) translate(${-cam.px}px, ${-cam.py}px)`,
        }}
      >
        {/* liste des mois qui défile */}
        <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, top: -S, width: L.W, filter: motionBlur > 0.3 ? `url(#${filterId})` : undefined }}>
            {g.months.map((mo, m) => {
              if (mo.top - S > L.H + 50 || mo.top + mo.height - S < c.listTop - 200) return null;
              const firstCol = mo.offset;
              return (
                <React.Fragment key={m}>
                  <div
                    style={{
                      position: "absolute",
                      left: Math.min(c.padX + firstCol * g.cellW + g.cellW / 2 - c.numberSize * 0.45, L.W - c.padX - mo.label.length * c.monthTitleSize * 0.6),
                      top: mo.top,
                      fontSize: c.monthTitleSize,
                      fontWeight: 700,
                      letterSpacing: -c.monthTitleSize * 0.02,
                      color: COLORS.text,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {mo.label}
                  </div>
                  {Array.from({ length: mo.rows }, (_, r) => (
                    <div
                      key={`s${r}`}
                      style={{
                        position: "absolute",
                        left: r === 0 ? c.padX + firstCol * g.cellW : c.padX,
                        right: c.padX,
                        top: mo.top + g.titleH + r * c.cellH,
                        height: 1.5,
                        background: COLORS.separator,
                      }}
                    />
                  ))}
                  {Array.from({ length: mo.days }, (_, i) => {
                    const d = i + 1;
                    const pt = g.dayCenter(m, d);
                    const col = (mo.offset + i) % 7;
                    const isToday = ending ? m === 0 && d === 1 : m === 11 && d === mo.days;
                    return (
                      <React.Fragment key={d}>
                        {isToday && today > 0 && (
                          <div
                            style={{
                              position: "absolute",
                              left: pt.x - g.ringD / 2,
                              top: pt.y - g.ringD / 2,
                              width: g.ringD,
                              height: g.ringD,
                              borderRadius: "50%",
                              background: COLORS.today,
                              transform: `scale(${today})`,
                            }}
                          />
                        )}
                        <div
                          style={{
                            position: "absolute",
                            left: pt.x - g.cellW / 2,
                            width: g.cellW,
                            top: pt.y - c.numberSize * 0.6,
                            height: c.numberSize * 1.2,
                            lineHeight: `${c.numberSize * 1.2}px`,
                            textAlign: "center",
                            fontSize: c.numberSize,
                            fontWeight: isToday ? 650 : 450,
                            color: isToday && today > 0.5 ? "#000" : col >= 5 ? COLORS.secondary : COLORS.text,
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {d}
                        </div>
                      </React.Fragment>
                    );
                  })}
                </React.Fragment>
              );
            })}
          </div>
        </div>
        {/* barre fixe : année + jours de la semaine */}
        <div style={{ position: "absolute", left: 0, top: 0, width: L.W, height: c.listTop - 12, background: COLORS.background }} />
        <div style={{ position: "absolute", left: 0, top: c.listTop - 12, width: L.W, height: 1.5, background: COLORS.separator }} />
        <div style={{ position: "absolute", left: c.padX, top: c.navY, fontSize: c.monthTitleSize * 0.62, fontWeight: 600, color: COLORS.text }}>
          ‹ {year}
        </div>
        <div style={{ position: "absolute", right: c.padX, top: c.navY - 4, display: "flex", gap: c.monthTitleSize * 0.7 }}>
          {[0, 1].map((k) => (
            <svg key={k} width={c.monthTitleSize * 0.62} height={c.monthTitleSize * 0.62} viewBox="0 0 24 24" fill="none" stroke={COLORS.text} strokeWidth={2} strokeLinecap="round">
              {k === 0 ? (
                <>
                  <circle cx="10.5" cy="10.5" r="6.5" />
                  <path d="M15.5 15.5 20 20" />
                </>
              ) : (
                <path d="M12 4v16M4 12h16" />
              )}
            </svg>
          ))}
        </div>
        {CALENDAR.weekdays.map((d, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: c.padX + i * g.cellW,
              width: g.cellW,
              top: c.weekdayY,
              textAlign: "center",
              fontSize: c.numberSize * 0.5,
              fontWeight: 600,
              color: COLORS.secondary,
            }}
          >
            {d}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
