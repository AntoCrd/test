/**
 * ============================================================
 *  LE FILM DE 2026 : TOUT CE QUE TU PEUX MODIFIER EST ICI
 * ============================================================
 *  - L'histoire : section STORY (les plans dans l'ordre, leur durée en beats)
 *  - Cadrages   : `c` (vertical) et `ch` (horizontal) sur chaque plan
 *  - Musique    : section MUSIC (fichier dans public/music/)
 *  - Sons réels : section AMBIENCE
 *  - Timings    : section TIMELINE
 *
 *  Après modification : `npm run stills` pour vérifier, puis `npm run render -- vertical`.
 */
import { MEDIA } from "./media.generated";

export type MediaId = keyof typeof MEDIA;
/** Point de l'image à garder au centre du cadre (0..1 ; 0 = gauche/haut, 1 = droite/bas). */
export type Center = [number, number];

export type Shot = {
  id: MediaId;
  /** Durée en beats (1 beat = 0,48 s à 125 BPM). */
  beats: number;
  c?: Center;
  /** Cadrage en horizontal (sinon `c`). */
  ch?: Center;
  /** Vitesse d'une vidéo (1 = normale). */
  speed?: number;
};
/** Passage par le calendrier : la photo d'avant se range dans son jour, on défile, on plonge dans un autre jour. */
export type CalendarJump = { from: string; to: string; beats: number };
export type Step = Shot | CalendarJump;

// ------------------------------------------------------------
//  L'HISTOIRE
// ------------------------------------------------------------
export const STORY: Step[] = [
  // 1. Le début d'année (3 à 10,2 s)
  { id: "a004", beats: 2, c: [0.5, 0.5] },
  { from: "01-05", to: "03-10", beats: 3 },
  { id: "a022", beats: 2, c: [0.5, 0.45] },
  { id: "v032", beats: 3, c: [0.5, 0.5] },
  { id: "v010", beats: 2, c: [0.5, 0.5] },
  { id: "v038", beats: 3, c: [0.5, 0.5] },

  // On passe à une autre semaine
  { from: "05-14", to: "05-23", beats: 3 },

  // 2. Les courses (11,6 à 18,4 s)
  { id: "m12", beats: 1, c: [0.5, 0.5] },
  { id: "v043", beats: 3, c: [0.5, 0.5] },
  { id: "a046", beats: 2, c: [0.5, 0.5] },
  { id: "v047", beats: 2, c: [0.5, 0.5] },
  { id: "a048", beats: 2, c: [0.49, 0.5] },
  { id: "m11", beats: 2, c: [0.5, 0.45] },
  { id: "m13", beats: 2, c: [0.5, 0.5] },

  // Au mois suivant
  { from: "05-31", to: "06-12", beats: 3 },

  // 3. L'été, ça monte (19,8 à 26 s, la musique respire)
  { id: "a057", beats: 2, c: [0.55, 0.5] },
  { id: "a056", beats: 1, c: [0.5, 0.47] },
  { id: "v065", beats: 2, c: [0.5, 0.5], speed: 1.5 },
  { id: "v068", beats: 2, c: [0.5, 0.5], speed: 1.5 },
  { id: "v016", beats: 2, c: [0.5, 0.5] },
  { id: "v080", beats: 4, c: [0.5, 0.5], speed: 1.6 },

  // 4. Le drop (26 à 33,7 s)
  { id: "a079", beats: 2, c: [0.5, 0.5] },
  { id: "v081", beats: 2, c: [0.5, 0.5], speed: 1.4 },
  { id: "v084", beats: 1, c: [0.5, 0.5] },
  { id: "a086", beats: 1, c: [0.5, 0.5] },
  { id: "a089", beats: 1, c: [0.5, 0.5] },
  { id: "m18", beats: 1, c: [0.5, 0.5] },
  { id: "v099", beats: 2, c: [0.5, 0.5] },
  { id: "v019", beats: 1, c: [0.5, 0.5] },
  { id: "v100", beats: 2, c: [0.5, 0.5] },
  { id: "m20", beats: 1, c: [0.55, 0.5] },
  { id: "u001", beats: 2, c: [0.5, 0.5] },

  // De la fin de l'été à l'automne
  { from: "08-21", to: "11-14", beats: 3 },

  // 5. La fin d'année (35,2 à 43,3 s)
  { id: "m21", beats: 2, c: [0.5, 0.5] },
  { id: "a118", beats: 1, c: [0.53, 0.5] },
  { id: "v022", beats: 1, c: [0.5, 0.5] },
  { id: "m23", beats: 1, c: [0.5, 0.5] },
  { id: "v126", beats: 2, c: [0.5, 0.5], speed: 1.6 },
  { id: "v130", beats: 1, c: [0.5, 0.5] },
  { id: "m25", beats: 1, c: [0.45, 0.5] },
  { id: "b2199", beats: 2, c: [0.6, 0.5] },
  { id: "a133", beats: 2, c: [0.5, 0.5] },
  { id: "b2242", beats: 4, c: [0.62, 0.5] },
];

// ------------------------------------------------------------
//  CALENDRIER
// ------------------------------------------------------------
export const CALENDAR = {
  year: 2026,
  months: ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"],
  weekdays: ["L", "M", "M", "J", "V", "S", "D"],
  weekStartsOnMonday: true,
};

/** Après 2027 :
 *  "days" : les jours de l'année vide s'allument un par un, sur le rythme, de plus en plus vite, puis noir ;
 *  "lock" : le rond du 1er janvier s'ouvre sur un écran verrouillé noir, à 00:00. */
export const ENDING = (process.env.REMOTION_END ?? "days") as "days" | "lock";

/** Textes de l'écran verrouillé. */
export const LOCK = {
  date: "Vendredi 1 janvier",
  time: "00:00",
  notification: { weekday: "VEN", day: "1", title: "2027", text: "Toute l’année", when: "maintenant" },
};

// ------------------------------------------------------------
//  TIMELINE (secondes)
// ------------------------------------------------------------
const BPM = Number(process.env.REMOTION_BPM ?? 125); // celui de la musique (voir MUSIC)
const BEAT = 60 / BPM;
const OPEN = 3.0; // le calendrier défile jusqu'au 31 décembre, puis s'ouvre sur le premier plan
const CLOSE = OPEN + STORY.reduce((s, x) => s + x.beats * BEAT, 0) - BEAT;

export const TIMELINE = {
  fps: 60,
  beat: BEAT,
  open: OPEN,
  /** Le dernier plan se referme en rond blanc sur le 31 décembre. */
  close: CLOSE,
  /** 2026 (rempli de photos) devient 2027 (vide). */
  newYear: CLOSE + 5 * BEAT,
  /** On est arrivé sur le 1er janvier 2027 : la fin choisie (ENDING) commence. */
  wake: CLOSE + 9 * BEAT,
  /** La notification arrive (fin "lock"). */
  notif: CLOSE + 11 * BEAT,
  /** L'écran s'éteint, la musique se coupe avec lui. */
  off: CLOSE + 17 * BEAT,
  end: CLOSE + 17 * BEAT + (ENDING === "lock" ? 1.5 : 0.7),
};

// ------------------------------------------------------------
//  MUSIQUE, SONS RÉELS, BRUITAGES
// ------------------------------------------------------------
export const MUSIC = {
  /** Chemin relatif à public/. null = pas de musique.
   *  "music/mixkit-forbidden.mp3", "mixkit-tomorrow.mp3", "mixkit-newyear.mp3" : vraies musiques libres (licence Mixkit),
   *  préparées et calées par `python3 scripts/mixkit.py` (non versionnées), 125 BPM.
   *  "music/mixkit-speed.mp3", "mixkit-trizzy.mp3" : instrus trap, 140 BPM (REMOTION_BPM=140 au rendu).
   *  Autre tempo : changer BPM dans TIMELINE (music/peps.mp3 = 132, music/film.mp3 = 120).
   *  Pour poster avec un son de la bibliothèque Instagram/TikTok : `npm run render -- --no-music`. */
  src: "music/mixkit-forbidden.mp3" as string | null,
  volume: 0.78, // la marge évite la saturation avec les bruitages ; scripts/render.ts remonte le niveau final
  fadeOut: 0.12, // secondes, à partir de TIMELINE.off
};

/** Le vrai son de certaines vidéos, mélangé à la musique (le plan = son id dans STORY). volume 0 = coupé. */
export const AMBIENCE: { shot: MediaId; file: string; volume: number; lead?: number }[] = [
  { shot: "v080", file: "media/amb/v080.wav", volume: 0.5, lead: 0.4 },
  { shot: "v084", file: "media/amb/v084.wav", volume: 0.5 },
];

export const SFX = { volume: 0.6 };

// ------------------------------------------------------------
//  COULEURS
// ------------------------------------------------------------
export const COLORS = {
  background: "#000000",
  text: "#FFFFFF",
  secondary: "#8E8E93",
  separator: "#2C2C2E",
  today: "#FFFFFF",
};

export const FONT_FAMILY = `"Inter", -apple-system, "SF Pro Display", "Helvetica Neue", sans-serif`;
