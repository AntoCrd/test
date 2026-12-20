import React from "react";
import { AbsoluteFill } from "remotion";
import { COLORS, CHAPTERS, MONTHS, PhotoId, SCENE_PHOTOS, TIMELINE } from "../config";
import type { Layout, Rect } from "../layout";
import { Highlight } from "../components/Highlight";
import { Heart } from "../components/Icons";
import { Photo, PhotoSequence } from "../components/Photo";
import { clamp01, easeInOut, lerp, lerpRect, POP, prog, rectStyle, SNAPPY, SOFT, spr } from "../lib/anim";
import { indexAt, CHAPTER_SEGMENTS, MONTH_CUTS } from "../lib/timeline";
import { calGeometry } from "./Calendar";

const SHADOW = "0 0 0 1.5px rgba(255,255,255,0.07), 0 30px 80px rgba(0,0,0,0.6)";
const YEAR = 2026;

/** Rectangle, rotation et arrondi de la grande photo selon le temps. */
const heroState = (L: Layout, t: number, fps: number) => {
  const g = calGeometry(L);
  const startD = g.ringD * L.calendar.zoom;
  const start: Rect = { x: L.W / 2 - startD / 2, y: L.H / 2 - startD / 2, w: startD, h: startD };
  const pop: Rect = { x: L.W / 2 - L.pop.w / 2, y: L.H / 2 - L.pop.h / 2, w: L.pop.w, h: L.pop.h };
  const p1 = spr(t, TIMELINE.pop, fps, POP);
  const p2 = spr(t, TIMELINE.pop + 0.85, fps, { damping: 22, stiffness: 90 });
  const p3 = spr(t, TIMELINE.chapters, fps, { damping: 24, stiffness: 110 });
  let rect = lerpRect(start, pop, p1);
  let rot = lerp(-16, -4, p1);
  let radius = lerp(startD / 2, 30, clamp01(p1 * 1.6));
  rect = lerpRect(rect, L.months.photo, p2);
  rot = lerp(rot, 0, p2);
  radius = lerp(radius, 34, p2);
  rect = lerpRect(rect, L.chapter.photo, p3);
  return { rect, rot, radius };
};

const MonthPanel: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const m = L.months;
  const enter = spr(t, TIMELINE.pop + 1.05, fps, SOFT);
  const exit = spr(t, TIMELINE.chapters - 0.1, fps, SOFT);
  const k = Math.max(0, indexAt(MONTH_CUTS, t));
  const pk = k === 0 ? 1 : spr(t, MONTH_CUTS[k], fps, SNAPPY);
  const pos = k === 0 ? 0 : lerp(k - 1, k, pk);

  if (m.mode === "sidebar") {
    const header = 150;
    const listH = m.panel.h - header - 24;
    const total = MONTHS.length * m.rowH;
    const scroll = Math.max(0, Math.min(total - listH, pos * m.rowH + m.rowH / 2 - listH / 2));
    const dx = lerp(-(m.panel.w + 120), 0, enter) - (m.panel.w + 120) * exit;
    return (
      <div style={{ ...rectStyle(m.panel), transform: `translateX(${dx}px)`, background: COLORS.surface, borderRadius: 34, boxShadow: SHADOW, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 36, top: 34, fontSize: 26, fontWeight: 600, color: COLORS.secondary, letterSpacing: 0.2 }}>Bibliothèque</div>
        <div style={{ position: "absolute", left: 34, top: 66, fontSize: 60, fontWeight: 750, letterSpacing: -1.5, color: COLORS.text }}>{YEAR}</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: header, height: listH, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 0, right: 0, top: -scroll }}>
            <div
              style={{
                position: "absolute",
                left: 16,
                right: 16,
                top: pos * m.rowH + 8,
                height: m.rowH - 16,
                borderRadius: 22,
                background: COLORS.selection,
              }}
            />
            {MONTHS.map((mo, i) => {
              const active = clamp01(1 - Math.abs(pos - i));
              return (
                <div key={i} style={{ position: "absolute", left: 30, right: 30, top: i * m.rowH, height: m.rowH, display: "flex", alignItems: "center", gap: 22, opacity: 0.6 + 0.4 * active }}>
                  <Photo id={mo.photo} radius={16} style={{ width: m.thumb, height: m.thumb, flexShrink: 0 }} />
                  <div style={{ fontSize: m.labelSize, fontWeight: 600, color: active > 0.5 ? "#000" : COLORS.text, flex: 1 }}>{mo.label}</div>
                  <div style={{ fontSize: m.labelSize * 0.72, fontWeight: 500, color: active > 0.5 ? "rgba(0,0,0,0.5)" : COLORS.secondary }}>{YEAR}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // Vertical : bande horizontale de vignettes qui défile.
  const chipW = m.rowH;
  const side = 44;
  const total = MONTHS.length * chipW + side * 2;
  const scroll = Math.max(0, Math.min(total - L.W, side + pos * chipW + chipW / 2 - L.W / 2));
  const dy = lerp(-320, 0, enter) - 420 * exit;
  return (
    <div style={{ ...rectStyle(m.panel), transform: `translateY(${dy}px)`, opacity: enter * (1 - exit) }}>
      <div style={{ position: "absolute", top: 0, left: side - scroll, height: m.panel.h }}>
        {MONTHS.map((mo, i) => {
          const active = clamp01(1 - Math.abs(pos - i));
          return (
            <div key={i} style={{ position: "absolute", left: i * chipW, width: chipW, top: 0, height: m.panel.h, display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div
                style={{
                  width: m.thumb + 12,
                  height: m.thumb + 12,
                  borderRadius: 30,
                  padding: 6,
                  boxSizing: "border-box",
                  background: `rgba(255,255,255,${active})`,
                  transform: `scale(${1 + 0.06 * active})`,
                  opacity: 0.5 + 0.5 * active,
                }}
              >
                <Photo id={mo.photo} radius={24} style={{ width: m.thumb, height: m.thumb }} />
              </div>
              <div
                style={{
                  marginTop: 14,
                  padding: "6px 16px",
                  borderRadius: 999,
                  background: `rgba(255,255,255,${active})`,
                  color: active > 0.5 ? "#000" : COLORS.secondary,
                  fontSize: m.labelSize,
                  fontWeight: 650,
                }}
              >
                {mo.short}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/** Apparition façon keynote : montée + flou qui se dissipe. */
const reveal = (p: number, exit: number): React.CSSProperties => ({
  opacity: clamp01(p * 1.4) * (1 - exit),
  transform: `translateY(${(1 - p) * 46 - exit * 46}px)`,
  filter: p < 0.98 || exit > 0.02 ? `blur(${Math.max(0, 1 - p) * 14 + exit * 14}px)` : undefined,
});

const ChapterText: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const lo = L.chapter;
  const avail = L.W - lo.textX - (L.W - lo.textX > 900 ? 72 : 64);
  const start = TIMELINE.chapters + 0.35;
  const bars = spr(t, start - 0.05, fps, SOFT) * (1 - prog(t, TIMELINE.mosaic, TIMELINE.mosaic + 0.3));
  return (
    <>
      {/* barres de progression des chapitres (façon Souvenirs) */}
      {CHAPTERS.length > 1 && (
        <div style={{ position: "absolute", left: lo.textX, top: lo.textY - (L.months.mode === "strip" ? 34 : 64), width: Math.min(avail, 420), display: "flex", gap: 10, opacity: bars }}>
          {CHAPTER_SEGMENTS.map((seg, i) => {
            const f = prog(t, i === 0 ? start : seg.start, seg.end, (n) => n);
            return (
              <div key={i} style={{ flex: 1, height: 8, borderRadius: 4, background: "rgba(255,255,255,0.18)", overflow: "hidden" }}>
                <div style={{ width: `${f * 100}%`, height: "100%", background: COLORS.text }} />
              </div>
            );
          })}
        </div>
      )}
      {CHAPTERS.map((ch, i) => {
        const seg = CHAPTER_SEGMENTS[i];
        const last = i === CHAPTERS.length - 1;
        const t0 = i === 0 ? start : seg.start - 0.04;
        if (t < t0 - 0.01 || (!last && t > seg.end + 0.2)) return null;
        const exit = last ? 0 : prog(t, seg.end - 0.16, seg.end + 0.14, easeInOut);
        const size = Math.min(lo.titleSize, avail / (ch.title.length * 0.6));
        const item = (delay: number) => reveal(spr(t, t0 + delay, fps, { damping: 22, stiffness: 150 }), exit);
        const hl = prog(t, t0 + 0.2, t0 + 0.52, easeInOut);
        return (
          <div key={i} style={{ position: "absolute", left: lo.textX, top: lo.textY, width: avail }}>
            <div style={{ fontSize: size, fontWeight: 780, letterSpacing: -size * 0.04, lineHeight: 1.05, color: COLORS.text, ...item(0) }}>
              <Highlight progress={hl}>{ch.title}</Highlight>
            </div>
            <div style={{ marginTop: 18, fontSize: lo.subtitleSize, fontWeight: 500, color: COLORS.secondary, ...item(0.06) }}>{ch.subtitle}</div>
            {ch.badge && (
              <div style={{ marginTop: 34, ...item(0.12) }}>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 12,
                    padding: `${lo.badgeSize * 0.36}px ${lo.badgeSize * 0.7}px ${lo.badgeSize * 0.36}px ${lo.badgeSize * 0.5}px`,
                    borderRadius: 999,
                    background: COLORS.surface,
                    border: "1.5px solid rgba(255,255,255,0.08)",
                    fontSize: lo.badgeSize,
                    fontWeight: 600,
                    color: COLORS.text,
                  }}
                >
                  <Heart size={lo.badgeSize * 1.05} color={COLORS.text} fill={COLORS.text} />
                  {ch.badge}
                </span>
              </div>
            )}
          </div>
        );
      })}
    </>
  );
};

export const Library: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const { rect, rot, radius } = heroState(L, t, fps);
  const blur = prog(t, TIMELINE.mosaic, TIMELINE.mosaic + 0.45, easeInOut);
  const out = prog(t, TIMELINE.mosaic + 0.1, TIMELINE.mosaic + 0.55);
  const redCover = 1 - prog(t, TIMELINE.pop, TIMELINE.pop + 0.3);

  const ids: PhotoId[] = [SCENE_PHOTOS.pop, ...MONTHS.map((m) => m.photo), ...CHAPTERS.flatMap((l) => l.photos)];
  const cuts = [-1, ...MONTH_CUTS, ...CHAPTER_SEGMENTS.flatMap((s) => s.photoCuts)];
  const k = Math.max(0, indexAt(MONTH_CUTS, t));
  const chip = prog(t, TIMELINE.months, TIMELINE.months + 0.4) * (1 - prog(t, TIMELINE.chapters - 0.2, TIMELINE.chapters + 0.1));

  return (
    <AbsoluteFill style={{ opacity: 1 - out, filter: blur > 0 ? `blur(${blur * 34}px)` : undefined }}>
      {t < TIMELINE.chapters + 0.6 && <MonthPanel L={L} t={t} fps={fps} />}
      {t >= TIMELINE.chapters && <ChapterText L={L} t={t} fps={fps} />}
      <div
        style={{
          ...rectStyle(rect),
          borderRadius: radius,
          overflow: "hidden",
          transform: `rotate(${rot}deg) scale(${1 + blur * 0.05})`,
          boxShadow: SHADOW,
          background: "#1C1C1E",
        }}
      >
        <PhotoSequence ids={ids} cuts={cuts} t={t} fps={fps} large />
        {redCover > 0 && <div style={{ position: "absolute", inset: 0, background: COLORS.today, opacity: redCover }} />}
        {chip > 0 && (
          <div
            style={{
              position: "absolute",
              left: 28,
              bottom: 28,
              padding: "14px 26px",
              borderRadius: 999,
              background: "rgba(20,20,22,0.55)",
              border: "1.5px solid rgba(255,255,255,0.12)",
              backdropFilter: "blur(20px)",
              fontSize: L.months.mode === "strip" ? 40 : 34,
              fontWeight: 650,
              color: COLORS.text,
              opacity: chip,
              transform: `translateY(${(1 - chip) * 20}px)`,
            }}
          >
            {MONTHS[k].label} {YEAR}
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};
