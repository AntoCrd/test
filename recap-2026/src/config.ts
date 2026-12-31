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
 *  Après modification : `npm run stills` pour vérifier, puis `npm run render`.
 */
import { MEDIA } from "./media.generated";

export type MediaId = keyof typeof MEDIA;
/** Point de l'image à garder au centre du cadre (0..1 ; 0 = gauche/haut, 1 = droite/bas). */
export type Center = [number, number];

/** Mouvement de caméra d'un plan :
 *  in / out : on avance / on recule doucement     punch : arrive un peu zoomé et se pose sur le beat
 *  rush     : on fonce dans l'image               still : fixe (pour les vidéos, qui bougent déjà) */
export type Move = "in" | "out" | "punch" | "rush" | "still";

export type Shot = {
  id: MediaId;
  /** Durée en beats (1 beat = 0,5 s à 120 BPM). */
  beats: number;
  c?: Center;
  /** Cadrage en horizontal (sinon `c`). */
  ch?: Center;
  /** La caméra glisse de `c` à `to` pendant le plan (panoramique dans une photo large). */
  to?: Center;
  move?: Move;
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
  // Prologue
  { id: "a132", beats: 2, c: [0.6, 0.5], ch: [0.5, 0.52], move: "in" },
  { id: "a133", beats: 3, c: [0.47, 0.5], ch: [0.5, 0.45], move: "in" },
  { id: "a134", beats: 3, c: [0.47, 0.5], ch: [0.5, 0.42], move: "in" },
  // On rembobine l'année
  { from: "12-17", to: "01-05", beats: 4 },

  // 1. L'hiver
  { id: "a004", beats: 3, move: "in" },
  { id: "a005", beats: 2, c: [0.72, 0.5], to: [0.6, 0.5], ch: [0.5, 0.55], move: "still" },
  { id: "v006", beats: 2.5, c: [0.42, 0.4], ch: [0.5, 0.42], move: "still" },
  { id: "m03", beats: 1.5, c: [0.55, 0.5], ch: [0.5, 0.42], move: "punch" },
  { id: "a012", beats: 2, c: [0.38, 0.6], ch: [0.5, 0.6], move: "in" },
  { id: "v005", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.38], move: "still" },
  { id: "a016", beats: 1, c: [0.52, 0.5], ch: [0.5, 0.28], move: "punch" },
  { id: "a017", beats: 2, c: [0.45, 0.5], ch: [0.5, 0.45], move: "in" },

  // 2. Le printemps
  { id: "v020", beats: 2, c: [0.45, 0.5], ch: [0.5, 0.5], move: "still" },
  { id: "a023", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.42], move: "in" },
  { id: "m07", beats: 1, c: [0.5, 0.5], ch: [0.5, 0.42], move: "punch" },
  { id: "v028", beats: 1, c: [0.5, 0.5], ch: [0.5, 0.55], move: "still" },
  { id: "v032", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.6], move: "still" },
  { id: "a034", beats: 2, c: [0.45, 0.55], ch: [0.45, 0.6], move: "rush" },
  { id: "v038", beats: 1, c: [0.5, 0.5], ch: [0.5, 0.45], move: "still" },
  { id: "v040", beats: 1, c: [0.5, 0.5], ch: [0.5, 0.45], move: "still" },

  // 3. Le plus serré
  { from: "05-14", to: "05-23", beats: 3 },
  { id: "a051", beats: 1, c: [0.45, 0.5], ch: [0.5, 0.45], move: "punch" },
  { id: "v043", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.62], move: "still" },
  { id: "a044", beats: 0.5, c: [0.5, 0.5], ch: [0.6, 0.36], move: "still" },
  { id: "a045", beats: 0.5, c: [0.5, 0.5], ch: [0.55, 0.32], move: "still" },
  { id: "a046", beats: 1, c: [0.5, 0.5], ch: [0.55, 0.32], move: "in" },
  { id: "v047", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.52], move: "still" },
  { id: "a048", beats: 3, c: [0.49, 0.5], ch: [0.5, 0.42], move: "in" },
  { id: "m11", beats: 3, c: [0.5, 0.45], ch: [0.5, 0.3], move: "in" },

  // 4. L'été, on respire
  { from: "05-23", to: "06-12", beats: 3 },
  { id: "a057", beats: 3, c: [0.55, 0.5], ch: [0.5, 0.42], move: "in" },
  { id: "a055", beats: 2, c: [0.36, 0.5], to: [0.62, 0.5], ch: [0.5, 0.5], move: "still" },
  { id: "v061", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.76], move: "still", speed: 1.4 },
  { id: "v068", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.5], move: "still", speed: 1.4 },
  { id: "a069", beats: 2, c: [0.55, 0.5], ch: [0.55, 0.45], move: "in" },
  { id: "v016", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.45], move: "still" },
  { id: "v080", beats: 4, c: [0.5, 0.5], move: "still", speed: 1.6 },

  // 5. Le drop
  { id: "a079", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.52], move: "punch" },
  { id: "v081", beats: 2, c: [0.5, 0.5], move: "still", speed: 2 },
  { id: "v082", beats: 1, c: [0.5, 0.5], ch: [0.5, 0.45], move: "still" },
  { id: "a086", beats: 1, c: [0.5, 0.5], ch: [0.5, 0.45], move: "punch" },
  { id: "v084", beats: 1, c: [0.5, 0.5], ch: [0.5, 0.66], move: "still" },
  { id: "a089", beats: 1, c: [0.5, 0.5], ch: [0.5, 0.62], move: "punch" },
  { id: "m18", beats: 1, c: [0.5, 0.5], ch: [0.5, 0.5], move: "punch" },
  { id: "v099", beats: 1, c: [0.5, 0.5], ch: [0.55, 0.42], move: "still" },
  { id: "v100", beats: 0.5, c: [0.5, 0.5], ch: [0.5, 0.42], move: "still" },
  { id: "v019", beats: 0.5, c: [0.5, 0.5], ch: [0.5, 0.58], move: "still" },
  { id: "a101", beats: 1, c: [0.72, 0.5], ch: [0.6, 0.68], move: "in" },

  // 6. L'automne
  { from: "08-23", to: "10-13", beats: 3 },
  { id: "a111", beats: 2, c: [0.55, 0.5], ch: [0.5, 0.5], move: "in" },
  { id: "a113", beats: 2, c: [0.45, 0.5], to: [0.58, 0.5], ch: [0.5, 0.42], move: "still" },
  { id: "m21", beats: 1, c: [0.52, 0.5], ch: [0.5, 0.42], move: "punch" },
  { id: "a118", beats: 1, c: [0.55, 0.5], ch: [0.5, 0.42], move: "punch" },
  { id: "m23", beats: 1, c: [0.5, 0.5], ch: [0.5, 0.58], move: "punch" },
  { id: "v122", beats: 1, c: [0.5, 0.5], ch: [0.55, 0.45], move: "still" },

  // 7. Retour à la première image
  { id: "a136", beats: 2, c: [0.6, 0.5], ch: [0.5, 0.455], move: "in" },
  { id: "a135", beats: 4, c: [0.47, 0.5], ch: [0.5, 0.42], move: "out" },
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

// ------------------------------------------------------------
//  TIMELINE (secondes)
// ------------------------------------------------------------
const BEAT = 0.5; // 120 BPM, comme la musique
const OPEN = 3.0; // le calendrier défile jusqu'au 31 décembre, puis s'ouvre sur le premier plan
const CLOSE = OPEN + STORY.reduce((s, x) => s + x.beats * BEAT, 0) - 0.5;

export const TIMELINE = {
  fps: 60,
  beat: BEAT,
  open: OPEN,
  /** Le dernier plan se referme en rond blanc sur le 31 décembre. */
  close: CLOSE,
  /** 2026 (rempli de photos) devient 2027 (vide). */
  newYear: CLOSE + 2.0,
  end: CLOSE + 5.0,
};

// ------------------------------------------------------------
//  MUSIQUE, SONS RÉELS, BRUITAGES
// ------------------------------------------------------------
export const MUSIC = {
  /** Chemin relatif à public/. null = pas de musique.
   *  "music/film.mp3" est composée pour ce montage (python scripts/demo-audio.py film).
   *  Pour poster avec un son de la bibliothèque Instagram/TikTok : `npm run render -- --no-music`. */
  src: "music/film.mp3" as string | null,
  volume: 0.9,
  fadeOut: 1.0,
};

/** Le vrai son de certaines vidéos, mélangé à la musique (le plan = son id dans STORY). volume 0 = coupé. */
export const AMBIENCE: { shot: MediaId; file: string; volume: number; lead?: number }[] = [
  { shot: "v006", file: "media/amb/v006.wav", volume: 0.5 },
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
