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
export const playFrom = (x: Timed<Shot>) => {
  const prev = TIMED[x.k - 1];
  // déjà projeté sur l'écran de cinéma du plan d'avant
  if (prev && isShot(prev.step) && prev.step.screen) return prev.start + prev.step.screen.starts;
  return x.start - (near(x.k, -1) ? DIVE : 0);
};
/** Un plan qui précède un passage par le calendrier continue pendant qu'il se range. */
export const playTo = (x: Timed<Shot>) => x.end + (near(x.k, 1) ? SHRINK : 0);
export const jumpAfter = (x: Timed<Shot>) => near(x.k, 1);
export const jumpBefore = (x: Timed<Shot>) => near(x.k, -1);

export const nextShot = (x: Timed<Shot>) => SHOTS[SHOTS.indexOf(x) + 1] ?? null;
export const startOf = (id: Shot["id"]) => SHOTS.find((x) => x.step.id === id)?.start ?? Infinity;
