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
 *  in / out     : la caméra avance / recule dans la photo (vrai relief, grâce à la carte de profondeur)
 *  left / right : elle glisse sur le côté
 *  punch        : elle arrive un peu zoomée et se pose sur le beat
 *  rush         : elle fonce dans l'image
 *  still        : fixe (pour les vidéos, qui bougent déjà) */
export type Move = "in" | "out" | "left" | "right" | "punch" | "rush" | "still";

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
  /** Force du relief (1 = normal, 0 = photo à plat). */
  depth?: number;
  /** Point visé par la caméra dans la photo (sinon le centre du cadre). */
  aim?: Center;
  /** Vitesse d'une vidéo (1 = normale). */
  speed?: number;
  /** La photo montre un écran : le plan suivant y est projeté, puis la caméra entre dedans.
   *  corners : coins de l'écran (haut gauche, haut droite, bas droite, bas gauche). starts : début de la projection (s). */
  screen?: { starts: number; corners: [Center, Center, Center, Center] };
};
/** Passage par le calendrier : la photo d'avant se range dans son jour, on défile, on plonge dans un autre jour. */
export type CalendarJump = { from: string; to: string; beats: number };
export type Step = Shot | CalendarJump;

// ------------------------------------------------------------
//  L'HISTOIRE
// ------------------------------------------------------------
export const STORY: Step[] = [
  // Prologue
  { id: "a133", beats: 8, c: [0.5, 0.5], ch: [0.52, 0.47], move: "in", depth: 1.5 },
  // On rembobine l'année
  { from: "12-17", to: "01-03", beats: 4 },

  // 1. L'hiver
  { id: "a001", beats: 4, c: [0.5, 0.5], ch: [0.5, 0.5], screen: { starts: 0.5, corners: [[0.1004, 0.36], [0.8853, 0.3533], [0.8996, 0.6567], [0.096, 0.664]] } },
  { id: "a004", beats: 2, c: [0.5, 0.52], ch: [0.5, 0.56], move: "in", depth: 1.1 },
  { id: "v006", beats: 2, c: [0.42, 0.4], ch: [0.5, 0.42], move: "still" },
  { id: "a012", beats: 2, c: [0.38, 0.6], ch: [0.45, 0.58], move: "left" },
  { id: "a014", beats: 3, c: [0.33, 0.5], to: [0.72, 0.5], ch: [0.5, 0.62], move: "in" },
  { id: "a016", beats: 1, c: [0.52, 0.5], ch: [0.5, 0.27], move: "punch" },
  { id: "a017", beats: 2, c: [0.45, 0.5], ch: [0.5, 0.42], move: "right" },

  // 2. Le printemps
  { id: "m07", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.42], move: "in" },
  { id: "a025", beats: 1, c: [0.5, 0.52], ch: [0.5, 0.52], move: "punch" },
  { id: "v028", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.55], move: "still" },
  { id: "m08", beats: 1, c: [0.5, 0.5], ch: [0.5, 0.5], move: "in" },
  { id: "v032", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.6], move: "still" },
  { id: "a034", beats: 2, c: [0.45, 0.55], ch: [0.45, 0.58], aim: [0.45, 0.53], move: "rush" },
  { id: "v038", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.53], move: "still" },

  // 3. Le plus serré
  { from: "05-14", to: "05-23", beats: 3 },
  { id: "a051", beats: 2, c: [0.45, 0.5], ch: [0.5, 0.45], move: "left" },
  { id: "v043", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.62], move: "still" },
  { id: "a046", beats: 1, c: [0.5, 0.5], ch: [0.55, 0.325], move: "in", depth: 0.6 },
  { id: "v047", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.47], move: "still" },
  { id: "a048", beats: 3, c: [0.49, 0.5], ch: [0.5, 0.45], move: "in", depth: 0.6 },
  { id: "m11", beats: 3, c: [0.5, 0.45], ch: [0.5, 0.287], move: "in" },

  // 4. L'été, on respire
  { from: "05-23", to: "06-12", beats: 3 },
  { id: "a057", beats: 3, c: [0.55, 0.5], ch: [0.5, 0.42], move: "in" },
  { id: "a055", beats: 2, c: [0.36, 0.5], to: [0.62, 0.5], ch: [0.5, 0.5], move: "in" },
  { id: "m14", beats: 1, c: [0.55, 0.5], ch: [0.5, 0.38], move: "in" },
  { id: "v061", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.74], move: "still", speed: 1.4 },
  { id: "a069", beats: 2, c: [0.55, 0.5], ch: [0.55, 0.44], move: "in" },
  { id: "a073", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.5], aim: [0.48, 0.5], move: "in", depth: 2.2 },
  { id: "a078", beats: 1, c: [0.5, 0.5], ch: [0.5, 0.52], move: "right" },
  { id: "v080", beats: 4, c: [0.5, 0.5], move: "still", speed: 1.6 },

  // 5. Le drop
  { id: "a079", beats: 2, c: [0.5, 0.5], ch: [0.5, 0.52], move: "punch", depth: 1.4 },
  { id: "a086", beats: 1, c: [0.5, 0.62], to: [0.5, 0.42], ch: [0.5, 0.45], move: "in" },
  { id: "m18", beats: 1, c: [0.5, 0.5], ch: [0.5, 0.5], move: "in" },
  { id: "a095", beats: 2, c: [0.5, 0.6], ch: [0.5, 0.66], aim: [0.5, 0.7], move: "rush", depth: 0.8 },
  { id: "v099", beats: 1, c: [0.5, 0.5], ch: [0.55, 0.42], move: "still" },
  { id: "v019", beats: 1, c: [0.5, 0.5], ch: [0.5, 0.58], move: "still" },
  { id: "m20", beats: 1, c: [0.55, 0.5], ch: [0.5, 0.65], move: "in" },
  { id: "a101", beats: 1, c: [0.72, 0.5], ch: [0.6, 0.68], move: "left" },
  { id: "a103", beats: 1, c: [0.52, 0.5], ch: [0.5, 0.3], move: "punch" },
  { id: "a106", beats: 1, c: [0.5, 0.5], ch: [0.5, 0.45], move: "in" },

  // 6. L'automne
  { from: "09-11", to: "10-13", beats: 3 },
  { id: "a111", beats: 2, c: [0.6, 0.5], ch: [0.5, 0.5], move: "in" },
  { id: "m21", beats: 1, c: [0.52, 0.5], ch: [0.5, 0.42], move: "in" },
  { id: "a116", beats: 1, c: [0.38, 0.4], ch: [0.4, 0.4], move: "in" },
  { id: "a117", beats: 1, c: [0.5, 0.5], ch: [0.5, 0.5], move: "left", depth: 1.6 },
  { id: "m23", beats: 1, c: [0.5, 0.5], ch: [0.5, 0.58], move: "punch" },
  { id: "v122", beats: 1, c: [0.5, 0.5], ch: [0.55, 0.45], move: "still" },
  { id: "a128", beats: 1, c: [0.5, 0.5], ch: [0.5, 0.55], move: "in" },

  // 7. Retour au point de départ
  { id: "a136", beats: 2, c: [0.6, 0.5], ch: [0.5, 0.455], move: "in", depth: 0.7 },
  { id: "a132", beats: 4, c: [0.6, 0.5], ch: [0.5, 0.52], move: "out", depth: 1.2 },
];

/** Bandes noires cinéma (px en haut et en bas). Elles s'ouvrent sur le drop et reviennent pour la dernière image. */
export const LETTERBOX: { vertical: number; horizontal: number; openAt: MediaId; closeAt: MediaId } = {
  vertical: 0,
  horizontal: 96,
  openAt: "a079",
  closeAt: "a132",
};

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
  { shot: "a086", file: "media/amb/v084.wav", volume: 0.5 },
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
