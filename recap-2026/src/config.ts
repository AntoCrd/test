/**
 * ============================================================
 *  RÉCAP 2026 : TOUT CE QUE TU PEUX MODIFIER EST ICI
 * ============================================================
 *  - Photos     : section PHOTOS (fichiers dans public/photos/)
 *  - Textes     : section FILM (carton d'ouverture, minuit, carton de fin)
 *  - Plans      : section SHOTS (un plan par mois, avec légende)
 *  - Montage    : section SCENE_PHOTOS (montage rapide + plan de minuit)
 *  - Image      : section GRADE (étalonnage, grain, vignettage, bandes cinéma)
 *  - Musique    : section MUSIC (fichier dans public/music/)
 *  - Couleurs   : section COLORS
 *  - Timings    : section TIMELINE (en secondes)
 *
 *  Après modification : `npm run stills` pour vérifier, puis `npm run render`.
 */

export type Focal = { x: number; y: number }; // 0..1, (0.5, 0.5) = centre

export type PlaceholderKind = "hills" | "sea" | "city" | "mountain";

export type PhotoDef = {
  /** Chemin relatif à public/, ex. "photos/janvier.jpg". null = visuel de remplacement. */
  src: string | null;
  /** Point focal pour le recadrage "cover" (0..1). Centre par défaut. */
  focal?: Focal;
  /** Visuel de remplacement utilisé tant que src est null. */
  placeholder: { kind: PlaceholderKind; colors: [string, string, string, string]; seed: number };
};

// ------------------------------------------------------------
//  PHOTOS
//  Pour utiliser une vraie photo : mets le fichier dans public/photos/
//  et remplace `src: null` par `src: "photos/mon-fichier.jpg"`.
//  colors des remplacements = [ciel, plan arrière, plan avant, soleil]
// ------------------------------------------------------------
export const PHOTOS = {
  jan: { src: null, placeholder: { kind: "mountain", colors: ["#DCE5EE", "#A9BCCE", "#7F96AD", "#F6F1E6"], seed: 1 } },
  feb: { src: null, placeholder: { kind: "city", colors: ["#E8DFE6", "#C2B0BE", "#94808F", "#F4E6D8"], seed: 2 } },
  mar: { src: null, placeholder: { kind: "hills", colors: ["#E3EBDD", "#B9CCA9", "#8DA67A", "#F5EFD9"], seed: 3 } },
  apr: { src: null, placeholder: { kind: "hills", colors: ["#F3E4E4", "#D7B5B4", "#A98583", "#FBF1E3"], seed: 4 } },
  may: { src: null, placeholder: { kind: "sea", colors: ["#DDEAF0", "#9EC1D1", "#6F98AD", "#FBF3DF"], seed: 5 } },
  jun: { src: null, placeholder: { kind: "hills", colors: ["#F2EBD6", "#D5C38F", "#A8955E", "#FFF6DE"], seed: 6 } },
  jul: { src: null, placeholder: { kind: "sea", colors: ["#D4E8EF", "#7FB5C9", "#4F8BA3", "#FFF0D1"], seed: 7 } },
  aug: { src: null, placeholder: { kind: "sea", colors: ["#F5E1CF", "#E2B48E", "#B9825C", "#FFF4E2"], seed: 8 } },
  sep: { src: null, placeholder: { kind: "city", colors: ["#EDE6DA", "#C8B89F", "#9A876C", "#F9EFDC"], seed: 9 } },
  oct: { src: null, placeholder: { kind: "hills", colors: ["#F1E2D3", "#D6A57E", "#A9724E", "#FBEBD6"], seed: 10 } },
  nov: { src: null, placeholder: { kind: "mountain", colors: ["#E2E1E4", "#B6B3BC", "#8B8794", "#F2EEE8"], seed: 11 } },
  dec: { src: null, placeholder: { kind: "city", colors: ["#DCDDEA", "#A9AAC4", "#76789A", "#F3EAD6"], seed: 12 } },

  // Photos en plus pour le montage et le plan de minuit.
  best1: { src: null, placeholder: { kind: "sea", colors: ["#D8EBF2", "#86BCCF", "#5893AA", "#FFF2D6"], seed: 25 } },
  best2: { src: null, placeholder: { kind: "hills", colors: ["#F3E5D6", "#DBAC84", "#AE7752", "#FCEEDB"], seed: 27 } },
  best3: { src: null, placeholder: { kind: "city", colors: ["#E1E2EA", "#B2B4C6", "#80839C", "#F4ECDF"], seed: 22 } },
  best4: { src: null, placeholder: { kind: "mountain", colors: ["#E4EAF0", "#B4C3D1", "#8597A9", "#F8F4EC"], seed: 21 } },
} satisfies Record<string, PhotoDef>;

export type PhotoId = keyof typeof PHOTOS;

// ------------------------------------------------------------
//  TEXTES DU FILM
// ------------------------------------------------------------
export const FILM = {
  /** Carton d'ouverture, sur le premier plan. */
  presents: "TON NOM PRÉSENTE",
  title: "2026",
  tagline: "UNE ANNÉE EN FRANCE",
  /** Minuit : l'heure roule de 23:59 à 00:00. */
  before: { date: "31 DÉCEMBRE 2026", time: "23:59" },
  after: { date: "1ER JANVIER 2027", time: "00:00" },
  /** Carton de fin. */
  endTitle: "2027",
  endLine: "À SUIVRE",
  credit: "TON NOM",
};

// ------------------------------------------------------------
//  PLANS : un plan par mois (ou ce que tu veux), dans l'ordre.
//  `caption` s'affiche en bas du cadre en serif, `place` en petit.
//  Le premier plan porte le carton d'ouverture et dure plus longtemps.
// ------------------------------------------------------------
export const SHOTS: { photo: PhotoId; caption: string; place: string }[] = [
  { photo: "jan", caption: "Janvier", place: "France" },
  { photo: "feb", caption: "Février", place: "France" },
  { photo: "mar", caption: "Mars", place: "France" },
  { photo: "apr", caption: "Avril", place: "France" },
  { photo: "may", caption: "Mai", place: "France" },
  { photo: "jun", caption: "Juin", place: "France" },
  { photo: "jul", caption: "Juillet", place: "France" },
  { photo: "aug", caption: "Août", place: "France" },
  { photo: "sep", caption: "Septembre", place: "France" },
  { photo: "oct", caption: "Octobre", place: "France" },
  { photo: "nov", caption: "Novembre", place: "France" },
  { photo: "dec", caption: "Décembre", place: "France" },
];

// ------------------------------------------------------------
//  MONTAGE FINAL ET PLAN DE MINUIT
// ------------------------------------------------------------
export const SCENE_PHOTOS = {
  /** Montage rapide (une coupe par beat), juste avant minuit. */
  montage: ["best1", "mar", "best2", "jun", "aug", "best3", "oct", "may", "best4", "sep", "feb", "jul", "nov", "best1", "dec"] as PhotoId[],
  /** Plan de fond pendant minuit et le carton de fin (idéalement une photo de nuit). */
  midnight: "best3" as PhotoId,
};

// ------------------------------------------------------------
//  ÉTALONNAGE ET TEXTURE (appliqués aux photos)
// ------------------------------------------------------------
export const GRADE = {
  contrast: 1.06,
  saturation: 0.9,
  brightness: 0.97,
  /** Grain argentique (0 = aucun). */
  grain: 0.09,
  /** Vignettage (0 = aucun). */
  vignette: 0.45,
  /** Bandes noires cinéma (true = format scope 2.39:1 en horizontal, 4:5 en vertical). */
  letterbox: true,
};

// ------------------------------------------------------------
//  CALENDRIER (ouverture : défile de janvier au 31 décembre)
// ------------------------------------------------------------
export const CALENDAR = {
  year: 2026,
  months: ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"],
  weekdays: ["L", "M", "M", "J", "V", "S", "D"],
  weekStartsOnMonday: true,
};

// ------------------------------------------------------------
//  MUSIQUE
// ------------------------------------------------------------
export const MUSIC = {
  /** Chemin relatif à public/, ex. "music/track.mp3". null = vidéo muette. */
  src: null as string | null,
  /** Début de l'extrait dans le morceau, en secondes. */
  startFrom: 0,
  volume: 1,
  fadeIn: 0.3,
  fadeOut: 1.2,
};

// ------------------------------------------------------------
//  COULEURS
// ------------------------------------------------------------
export const COLORS = {
  background: "#000000",
  surface: "#1C1C1E",
  text: "#F5F2EC", // blanc légèrement chaud, plus "pellicule"
  secondary: "#8E8E93",
  separator: "#2C2C2E",
  today: "#FFFFFF", // rond du 31 décembre
};

export const FONT_FAMILY = `"Inter", -apple-system, "SF Pro Display", "Helvetica Neue", sans-serif`;
export const SERIF = `"Instrument Serif", "Times New Roman", serif`;

// ------------------------------------------------------------
//  TIMELINE (secondes). Chaque valeur = début de la scène.
// ------------------------------------------------------------
export const TIMELINE = {
  fps: 60,
  calendar: 0, // le calendrier défile jusqu'au 31 décembre
  open: 3.0, // le 31 s'ouvre sur le premier plan + carton "2026"
  shots: 6.0, // un plan par mois
  montage: 15.8, // montage rapide sur les beats
  midnight: 19.0, // noir, puis 23:59
  newYear: 22.6, // 23:59 -> 00:00
  endCard: 24.8, // "2027 · À suivre"
  outro: 28.4, // fondu au noir puis retour au calendrier (boucle)
  end: 30.0,
};

// ------------------------------------------------------------
//  COUPES CALÉES SUR LA MUSIQUE
//  Par défaut, coupes régulières. Si `npm run beats` a analysé la musique,
//  chaque coupe est déplacée sur le beat le plus proche (snapToBeats).
//  Tu peux aussi forcer tes propres instants (en secondes) :
//    shotCuts: [5.4, 6.3, ...]     (un instant par plan, à partir du 2e)
//    montageCuts: [15.8, 16.0, ...] (un instant par photo du montage)
// ------------------------------------------------------------
export const CUTS = {
  snapToBeats: true,
  shotCuts: null as number[] | null,
  montageCuts: null as number[] | null,
};
