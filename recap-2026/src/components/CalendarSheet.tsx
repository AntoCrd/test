import React from "react";
import { Img, staticFile } from "remotion";
import { CALENDAR, COLORS } from "../config";
import type { Layout, Rect } from "../layout";
import { DAYS_WITH_PHOTO } from "../media.generated";

const HAS_PHOTO = new Set(DAYS_WITH_PHOTO);
export const dayKey = (m: number, d: number) => `${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
export const parseDay = (key: string) => {
  const [m, d] = key.split("-").map(Number);
  return { m: m - 1, d };
};
export const thumbUrl = (key: string) => staticFile(`media/thumbs/${key}.jpg`);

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
  /** Vignette photo d'un jour. */
  const thumb = (m: number, d: number): Rect => {
    const mo = months[m];
    const i = mo.offset + d - 1;
    const w = cellW * 0.86;
    const h = c.cellH * 0.88;
    return { x: c.padX + ((i % 7) + 0.5) * cellW - w / 2, y: mo.top + titleH + (Math.floor(i / 7) + 0.5) * c.cellH - h / 2, w, h };
  };
  const scrollEnd = months[11].top - c.listTop;
  const ringD = c.numberSize * 1.8;
  return { cellW, titleH, months, dayCenter, thumb, scrollEnd, ringD };
};

/** Le calendrier iOS sombre, défilé de S pixels. `photos` : les jours vécus montrent leur photo. */
export const CalendarSheet: React.FC<{
  L: Layout;
  S: number;
  blur: number;
  photos?: boolean;
  /** Jour marqué du rond blanc, et taille du rond (0..1). */
  today?: { m: number; d: number; p: number };
  /** Jour visé : contour blanc (0..1). */
  aim?: { key: string; p: number };
  /** Photo montrée dans un jour à la place de sa vignette. */
  swap?: { key: string; src: string };
}> = ({ L, S, blur, photos = false, today, aim, swap }) => {
  const c = L.calendar;
  const g = calGeometry(L);
  const filterId = `vblur-${L.W}`;
  const radius = c.cellH * 0.12;
  return (
    <>
      <svg width={0} height={0} style={{ position: "absolute" }}>
        <filter id={filterId} x="0" y="-10%" width="100%" height="120%">
          <feGaussianBlur stdDeviation={`0 ${blur.toFixed(2)}`} />
        </filter>
      </svg>
      <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, top: -S, width: L.W, filter: blur > 0.3 ? `url(#${filterId})` : undefined }}>
          {g.months.map((mo, m) => {
            if (mo.top - S > L.H + 50 || mo.top + mo.height - S < c.listTop - 200) return null;
            return (
              <React.Fragment key={m}>
                <div
                  style={{
                    position: "absolute",
                    left: Math.min(c.padX + mo.offset * g.cellW + g.cellW / 2 - c.numberSize * 0.45, L.W - c.padX - mo.label.length * c.monthTitleSize * 0.6),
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
                      left: r === 0 ? c.padX + mo.offset * g.cellW : c.padX,
                      right: c.padX,
                      top: mo.top + g.titleH + r * c.cellH,
                      height: 1.5,
                      background: COLORS.separator,
                    }}
                  />
                ))}
                {Array.from({ length: mo.days }, (_, i) => {
                  const d = i + 1;
                  const key = dayKey(m, d);
                  const pt = g.dayCenter(m, d);
                  const col = (mo.offset + i) % 7;
                  const isToday = !!today && today.m === m && today.d === d;
                  const withPhoto = photos && HAS_PHOTO.has(key);
                  const r = g.thumb(m, d);
                  return (
                    <React.Fragment key={d}>
                      {withPhoto && (
                        <div style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: radius, overflow: "hidden" }}>
                          <Img src={swap?.key === key ? swap.src : thumbUrl(key)} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", filter: "brightness(0.82)" }} />
                        </div>
                      )}
                      {aim && aim.key === key && aim.p > 0 && (
                        <div
                          style={{
                            position: "absolute",
                            left: r.x - 5,
                            top: r.y - 5,
                            width: r.w + 10,
                            height: r.h + 10,
                            borderRadius: radius + 5,
                            border: "5px solid #fff",
                            opacity: Math.min(1, aim.p),
                            transform: `scale(${1.25 - 0.25 * aim.p})`,
                          }}
                        />
                      )}
                      {isToday && today.p > 0 && (
                        <div
                          style={{
                            position: "absolute",
                            left: pt.x - g.ringD / 2,
                            top: pt.y - g.ringD / 2,
                            width: g.ringD,
                            height: g.ringD,
                            borderRadius: "50%",
                            background: COLORS.today,
                            transform: `scale(${today.p})`,
                          }}
                        />
                      )}
                      <div
                        style={{
                          position: "absolute",
                          left: pt.x - g.cellW / 2,
                          width: g.cellW,
                          top: (withPhoto ? r.y + r.h / 2 : pt.y) - c.numberSize * 0.6,
                          height: c.numberSize * 1.2,
                          lineHeight: `${c.numberSize * 1.2}px`,
                          textAlign: "center",
                          fontSize: c.numberSize,
                          fontWeight: isToday ? 650 : withPhoto ? 700 : 450,
                          color: isToday && today.p > 0.5 ? "#000" : withPhoto ? "#fff" : col >= 5 ? COLORS.secondary : COLORS.text,
                          textShadow: withPhoto ? "0 1px 10px rgba(0,0,0,0.55)" : undefined,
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
        ‹ {CALENDAR.year}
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
    </>
  );
};
