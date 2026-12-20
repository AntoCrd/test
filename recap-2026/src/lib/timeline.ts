import { BEATS } from "../beats.generated";
import { CUTS, SCENE_PHOTOS, SHOTS, TIMELINE } from "../config";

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

const nShots = SHOTS.length;
const shotStep = (TIMELINE.montage - TIMELINE.shots) / Math.max(1, nShots - 1);
/** Début de chaque plan. Le premier commence à l'ouverture (il porte le titre). */
export const SHOT_CUTS: number[] = [
  TIMELINE.open,
  ...(CUTS.shotCuts ?? snap(even(TIMELINE.shots, TIMELINE.montage, nShots - 1), true, shotStep * 0.45)),
];

const montageStep = (TIMELINE.midnight - TIMELINE.montage) / SCENE_PHOTOS.montage.length;
/** Coupes du montage rapide. */
export const MONTAGE_CUTS: number[] = CUTS.montageCuts ?? snap(even(TIMELINE.montage, TIMELINE.midnight, SCENE_PHOTOS.montage.length), true, montageStep * 0.45);

/** Index du dernier repère <= t (ou -1). */
export const indexAt = (cuts: number[], t: number) => {
  let k = -1;
  for (let i = 0; i < cuts.length; i++) if (cuts[i] <= t) k = i;
  return k;
};
