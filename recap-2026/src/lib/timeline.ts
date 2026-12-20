import { BEATS } from "../beats.generated";
import { CARDS, CUTS, MONTAGE, TIMELINE } from "../config";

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
    out.push(prev !== undefined && best <= prev + 0.12 ? t : best);
  });
  return out;
};

const even = (start: number, end: number, n: number) => Array.from({ length: n }, (_, i) => start + (i * (end - start)) / n);

const cardStep = (TIMELINE.montage - 0.35 - TIMELINE.cards) / CARDS.length;
/** Arrivée de chaque carte. La dernière laisse 0,35 s pour plonger dans le montage. */
export const CARD_CUTS: number[] = CUTS.cardCuts ?? snap(even(TIMELINE.cards, TIMELINE.montage - 0.35, CARDS.length), true, cardStep * 0.45);

const montageStep = (TIMELINE.grid - TIMELINE.montage) / MONTAGE.photos.length;
/** Coupes du montage rapide. */
export const MONTAGE_CUTS: number[] = CUTS.montageCuts ?? snap(even(TIMELINE.montage, TIMELINE.grid, MONTAGE.photos.length), true, montageStep * 0.45);

/** Index du dernier repère <= t (ou -1). */
export const indexAt = (cuts: number[], t: number) => {
  let k = -1;
  for (let i = 0; i < cuts.length; i++) if (cuts[i] <= t) k = i;
  return k;
};
