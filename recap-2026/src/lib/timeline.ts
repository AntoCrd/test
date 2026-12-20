import { BEATS } from "../beats.generated";
import { CARDS, CUTS, MONTAGE, PhotoId, TIMELINE } from "../config";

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

/** Suite du montage : photos et cartons, dans l'ordre. */
export type MontageItem = { kind: "photo"; id: PhotoId } | { kind: "title"; text: string };
export const MONTAGE_SEQ: MontageItem[] = (() => {
  const seq: MontageItem[] = [];
  MONTAGE.photos.forEach((id, i) => {
    for (const ti of MONTAGE.titles) if (ti.at === i) seq.push({ kind: "title", text: ti.text });
    seq.push({ kind: "photo", id });
  });
  for (const ti of MONTAGE.titles) if (ti.at >= MONTAGE.photos.length) seq.push({ kind: "title", text: ti.text });
  return seq;
})();

const weights = MONTAGE_SEQ.map((it) => (it.kind === "title" ? MONTAGE.titleWeight : 1));
const unit = (TIMELINE.grid - TIMELINE.montage) / weights.reduce((a, b) => a + b, 0);
const weighted = weights.map((_, i) => TIMELINE.montage + unit * weights.slice(0, i).reduce((a, b) => a + b, 0));
/** Coupes du montage (une par photo ou carton). */
export const MONTAGE_CUTS: number[] = CUTS.montageCuts ?? snap(weighted, true, unit * 0.45);

/** Index du dernier repère <= t (ou -1). */
export const indexAt = (cuts: number[], t: number) => {
  let k = -1;
  for (let i = 0; i < cuts.length; i++) if (cuts[i] <= t) k = i;
  return k;
};
