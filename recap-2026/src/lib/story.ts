import { CalendarJump, Shot, Step, STORY, TIMELINE } from "../config";

export type Timed<T> = { step: T; start: number; end: number; k: number };

export const isShot = (s: Step): s is Shot => "id" in s;

/** Durée des mouvements calendrier <-> photo (secondes). */
export const SHRINK = 0.5;
export const DIVE = 0.55;

export const TIMED: Timed<Step>[] = (() => {
  let t = TIMELINE.open;
  return STORY.map((step, k) => {
    const start = t;
    t += step.beats * TIMELINE.beat;
    return { step, start, end: t, k };
  });
})();

export const SHOTS = TIMED.filter((x): x is Timed<Shot> => isShot(x.step));
export const JUMPS = TIMED.filter((x): x is Timed<CalendarJump> => !isShot(x.step));

const near = (k: number, d: number) => (TIMED[k + d] && !isShot(TIMED[k + d].step) ? (TIMED[k + d] as Timed<CalendarJump>) : null);
/** Un plan qui suit un passage par le calendrier commence à jouer pendant la plongée. */
export const playFrom = (x: Timed<Shot>) => x.start - (near(x.k, -1) ? DIVE : 0);
export const jumpAfter = (x: Timed<Shot>) => near(x.k, 1);
export const jumpBefore = (x: Timed<Shot>) => near(x.k, -1);

/** Fin "days" : nombre de jours de 2027 déjà allumés, x temps après wake. Un jour par temps, puis ça accélère jusqu'au 31 décembre. */
const YEAR_DAYS = 365;
const FULL = 7.5; // temps où toute l'année est allumée
const daysAt = (x: number) => (x < 3 ? 1 + Math.max(0, x) : Math.min(YEAR_DAYS, 4 * Math.exp(((x - 3) * Math.log(YEAR_DAYS / 4)) / (FULL - 3))));
/** Temps (en beats après wake) où le jour n (1 à 365) s'allume. */
export const beatOfDay = (n: number) => (n <= 4 ? n - 1 : 3 + (Math.log(n / 4) * (FULL - 3)) / Math.log(YEAR_DAYS / 4));
/** Où est le rond à l'instant t : il glisse du jour `from` au jour `to` (p de 0 à 1). */
export const dayAt = (t: number): { from: number; to: number; p: number } => {
  const x = (t - TIMELINE.wake) / TIMELINE.beat;
  const k = Math.floor(daysAt(x) + 1e-6);
  if (k <= 1) return { from: 1, to: 1, p: 1 };
  const dur = Math.min(0.3, (beatOfDay(k + 1) - beatOfDay(k)) * 0.6);
  const p = Math.max(0, Math.min(1, (x - beatOfDay(k)) / dur));
  return { from: k - 1, to: k, p: 1 - (1 - p) ** 3 };
};
/** Un petit tic par jour, sans descendre sous 45 ms entre deux. */
export const DAY_TICKS: number[] = (() => {
  const out: number[] = [];
  for (let n = 2; n <= YEAR_DAYS; n++) {
    const b = beatOfDay(n);
    if (!out.length || (b - out[out.length - 1]) * TIMELINE.beat >= 0.045) out.push(b);
  }
  return out;
})();
