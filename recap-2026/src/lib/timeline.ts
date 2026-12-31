import { BEATS } from "../beats.generated";
import { CUTS, SEQUENCE, STYLE, STYLES, TIMELINE, Transition, TRANSITIONS } from "../config";

const snap = (times: number[], keepFirst: boolean, maxShift: (i: number) => number) => {
  if (!CUTS.snapToBeats || BEATS.beats.length === 0) return times;
  const out: number[] = [];
  times.forEach((t, i) => {
    if (keepFirst && i === 0) return out.push(t);
    let best = t;
    let d = maxShift(i);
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

// durées qui raccourcissent au fil du film (ça accélère)
const n = SEQUENCE.length;
const weights = SEQUENCE.map((_, i) => {
  const x = n > 1 ? i / (n - 1) : 0;
  const st = STYLES[STYLE];
  return st.firstShot + (st.lastShot - st.firstShot) * Math.pow(x, STYLE === "montee" ? 1.6 : 0.9);
});
const total = weights.reduce((a, b) => a + b, 0);
const span = TIMELINE.wall - TIMELINE.open;
const starts = weights.map((_, i) => TIMELINE.open + (span * weights.slice(0, i).reduce((a, b) => a + b, 0)) / total);

/** Début de chaque plan du film. */
export const SEQ_CUTS: number[] = CUTS.sequenceCuts ?? snap(starts, true, (i) => ((span * weights[i]) / total) * 0.45);

/** Fin d'un plan. */
export const shotEnd = (k: number) => SEQ_CUTS[k + 1] ?? TIMELINE.wall;

/** Transition d'entrée de chaque plan, choisie selon sa durée. */
export const SEQ_TRANSITIONS: Transition[] = (() => {
  if (STYLE === "punchy") return SEQ_CUTS.map((_, k) => (k % 4 === 3 ? "zoom" : "cut"));
  if (STYLE === "fluide") return SEQ_CUTS.map((_, k) => (k % 3 === 2 ? "zoom" : "push"));
  if (STYLE === "montee")
    return SEQ_CUTS.map((s, k) => {
      const d = shotEnd(k) - s;
      return d >= 0.6 ? (k % 3 === 2 ? "zoom" : "push") : d >= 0.4 ? "zoom" : "cut";
    });
  const c = { slow: 0, medium: 0, fast: 0 };
  return SEQ_CUTS.map((s, k) => {
    const d = shotEnd(k) - s;
    const kind = d >= 0.7 ? "slow" : d >= 0.38 ? "medium" : "fast";
    const list = TRANSITIONS[kind];
    return list[c[kind]++ % list.length];
  });
})();

/** Index du dernier repère <= t (ou -1). */
export const indexAt = (cuts: number[], t: number) => {
  let k = -1;
  for (let i = 0; i < cuts.length; i++) if (cuts[i] <= t) k = i;
  return k;
};
