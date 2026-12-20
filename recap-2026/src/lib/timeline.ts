import { BEATS } from "../beats.generated";
import { CUTS, CHAPTERS, MONTHS, TIMELINE } from "../config";

const snap = (times: number[], keepFirst: boolean, maxShift: number) => {
  if (!CUTS.snapToBeats || BEATS.beats.length === 0) return times;
  const out: number[] = [];
  times.forEach((t, i) => {
    if (keepFirst && i === 0) return out.push(t);
    let best = t;
    let d = maxShift;
    for (const b of BEATS.beats) {
      if (Math.abs(b - t) < d) {
        d = Math.abs(b - t);
        best = b;
      }
    }
    const prev = out[out.length - 1];
    out.push(prev !== undefined && best <= prev + 0.2 ? t : best);
  });
  return out;
};

const even = (start: number, end: number, n: number) => Array.from({ length: n }, (_, i) => start + (i * (end - start)) / n);

const monthStart = TIMELINE.months + CUTS.monthsLead;
const monthStep = (TIMELINE.chapters - monthStart) / MONTHS.length;

/** Instant (s) où chaque mois devient actif. */
export const MONTH_CUTS: number[] =
  CUTS.monthCuts ?? snap(even(monthStart, TIMELINE.chapters, MONTHS.length), false, monthStep * 0.45);

export type LocationSegment = { start: number; end: number; photoCuts: number[] };

/** Découpage des lieux et instants de changement de photo. */
export const CHAPTER_SEGMENTS: LocationSegment[] = (() => {
  const all = even(TIMELINE.chapters, TIMELINE.mosaic, CHAPTERS.length);
  const segs = CHAPTERS.map((loc, i) => {
    const start = all[i];
    const end = i + 1 < all.length ? all[i + 1] : TIMELINE.mosaic;
    const n = loc.photos.length;
    return { start, end, photoCuts: snap(even(start, end, n), true, (end - start) / n / 2.5) };
  });
  if (CUTS.chapterCuts) {
    let k = 0;
    for (const s of segs) s.photoCuts = s.photoCuts.map(() => CUTS.chapterCuts![k++] ?? 0);
  }
  return segs;
})();

/** Index du dernier repère <= t (ou -1). */
export const indexAt = (cuts: number[], t: number) => {
  let k = -1;
  for (let i = 0; i < cuts.length; i++) if (cuts[i] <= t) k = i;
  return k;
};
