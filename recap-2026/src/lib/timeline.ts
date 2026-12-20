import { BEATS } from "../beats.generated";
import { CUTS, MONTHS, TIMELINE } from "../config";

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
const monthStep = (TIMELINE.bento - monthStart) / MONTHS.length;

/** Instant (s) où chaque mois devient actif. */
export const MONTH_CUTS: number[] =
  CUTS.monthCuts ?? snap(even(monthStart, TIMELINE.bento, MONTHS.length), false, monthStep * 0.45);

/** Index du dernier repère <= t (ou -1). */
export const indexAt = (cuts: number[], t: number) => {
  let k = -1;
  for (let i = 0; i < cuts.length; i++) if (cuts[i] <= t) k = i;
  return k;
};
