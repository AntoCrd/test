import React from "react";
import { AbsoluteFill } from "remotion";
import { CALENDAR, COLORS, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { easeInOut, lerp, lerpScale, prog } from "../lib/anim";

export const calGeometry = (L: Layout) => {
  const c = L.calendar;
  const cellW = (L.W - 2 * c.padX) / 7;
  const first = new Date(CALENDAR.year, CALENDAR.monthIndex, 1).getDay();
  const offset = CALENDAR.weekStartsOnMonday ? (first + 6) % 7 : first;
  const days = new Date(CALENDAR.year, CALENDAR.monthIndex + 1, 0).getDate();
  const cellOf = (d: number) => {
    const i = offset + d - 1;
    return { row: Math.floor(i / 7), col: i % 7 };
  };
  const numberCenter = (d: number) => {
    const { row, col } = cellOf(d);
    return { x: c.padX + (col + 0.5) * cellW, y: c.gridY + row * c.cellH + 26 + c.numberSize * 0.62 };
  };
  const ringD = c.numberSize * 1.75;
  return { cellW, offset, days, cellOf, numberCenter, ringD };
};

/** Caméra du calendrier (zoom vers le 31). */
export const calCamera = (L: Layout, t: number) => {
  const g = calGeometry(L);
  const target = g.numberCenter(CALENDAR.day);
  const p = prog(t, TIMELINE.calendar + 0.15, TIMELINE.calendar + 1.75, easeInOut);
  return {
    s: lerpScale(1, L.calendar.zoom, p),
    px: lerp(L.W / 2, target.x, p),
    py: lerp(L.H / 2, target.y, p),
  };
};

export const Calendar: React.FC<{ L: Layout; t: number }> = ({ L, t }) => {
  const c = L.calendar;
  const g = calGeometry(L);
  const cam = calCamera(L, t);
  const t0 = TIMELINE.calendar;
  const ring = prog(t, t0 + 0.95, t0 + 1.6, easeInOut);
  const fill = prog(t, t0 + 1.45, t0 + 1.75);
  const fade = prog(t, TIMELINE.pop + 0.1, TIMELINE.pop + 0.6);
  const rows = Math.ceil((g.offset + g.days) / 7);
  const circ = Math.PI * (g.ringD - 6);
  const eventDays = [3, 8, 12, 17, 19, 24, 27];

  return (
    <AbsoluteFill style={{ background: COLORS.surface, opacity: 1 - fade, filter: fade > 0 ? `blur(${fade * 10}px)` : undefined }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: L.W,
          height: L.H,
          transformOrigin: "0 0",
          transform: `translate(${L.W / 2}px, ${L.H / 2}px) scale(${cam.s}) translate(${-cam.px}px, ${-cam.py}px)`,
        }}
      >
        {/* barre de navigation */}
        <div style={{ position: "absolute", left: c.padX, top: c.titleY - c.yearSize * 1.6, fontSize: c.yearSize * 0.8, color: COLORS.red, fontWeight: 500 }}>
          ‹ {CALENDAR.year}
        </div>
        <div style={{ position: "absolute", right: c.padX, top: c.titleY - c.yearSize * 1.6, display: "flex", gap: c.yearSize * 0.9 }}>
          {["⌕", "+"].map((s) => (
            <span key={s} style={{ fontSize: c.yearSize * 0.95, color: COLORS.red, fontWeight: 400, lineHeight: 1 }}>
              {s}
            </span>
          ))}
        </div>
        <div style={{ position: "absolute", left: c.padX, top: c.titleY, fontSize: c.titleSize, fontWeight: 750, letterSpacing: -c.titleSize * 0.03, lineHeight: 1.1, color: COLORS.text }}>
          {CALENDAR.monthLabel}
        </div>
        {/* jours de la semaine */}
        {CALENDAR.weekdays.map((d, i) => (
          <div
            key={i}
            style={{
              position: "absolute",
              left: c.padX + i * g.cellW,
              width: g.cellW,
              top: c.weekdayY,
              textAlign: "center",
              fontSize: c.numberSize * 0.48,
              fontWeight: 600,
              color: i >= 5 ? "#B5B5BA" : COLORS.secondary,
            }}
          >
            {d}
          </div>
        ))}
        {/* séparateurs de semaine */}
        {Array.from({ length: rows }, (_, r) => (
          <div key={r} style={{ position: "absolute", left: c.padX, width: L.W - 2 * c.padX, top: c.gridY + r * c.cellH, height: 2, background: COLORS.separator }} />
        ))}
        {/* jours */}
        {Array.from({ length: g.days }, (_, i) => {
          const d = i + 1;
          const { col } = g.cellOf(d);
          const pt = g.numberCenter(d);
          const isTarget = d === CALENDAR.day;
          const color = isTarget && fill > 0.5 ? "#fff" : col >= 5 ? COLORS.secondary : COLORS.text;
          return (
            <React.Fragment key={d}>
              {isTarget && (
                <svg
                  width={g.ringD}
                  height={g.ringD}
                  style={{ position: "absolute", left: pt.x - g.ringD / 2, top: pt.y - g.ringD / 2, overflow: "visible" }}
                >
                  <circle cx={g.ringD / 2} cy={g.ringD / 2} r={(g.ringD - 6) / 2 * (0.9 + 0.1 * fill)} fill={COLORS.red} opacity={fill} />
                  <circle
                    cx={g.ringD / 2}
                    cy={g.ringD / 2}
                    r={(g.ringD - 6) / 2}
                    fill="none"
                    stroke={COLORS.red}
                    strokeWidth={5}
                    strokeLinecap="round"
                    strokeDasharray={circ}
                    strokeDashoffset={circ * (1 - ring)}
                    transform={`rotate(-90 ${g.ringD / 2} ${g.ringD / 2})`}
                  />
                </svg>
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
                  fontWeight: isTarget ? 650 : 450,
                  color,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {d}
              </div>
              {eventDays.includes(d) && (
                <div
                  style={{
                    position: "absolute",
                    left: pt.x - 6,
                    top: pt.y + c.numberSize * 0.95,
                    width: 12,
                    height: 12,
                    borderRadius: 6,
                    background: "#C7C7CC",
                  }}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
