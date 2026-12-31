/**
 * ============================================================
 *  RÉCAP 2026 : TOUT CE QUE TU PEUX MODIFIER EST ICI
 * ============================================================
 *  - Photos     : section PHOTOS (fichiers dans public/photos/)
 *  - Le film    : section SEQUENCE (ordre des photos) et FINAL_PHOTO
 *  - Transitions: section TRANSITIONS
 *  - Musique    : section MUSIC (fichier dans public/music/)
 *  - Couleurs   : section COLORS
 *  - Timings    : section TIMELINE (en secondes)
 *
 *  Après modification : `npm run stills` pour vérifier, puis `npm run render`.
 */

export type Focal = { x: number; y: number }; // 0..1, (0.5, 0.5) = centre

export type PlaceholderKind = "hills" | "sea" | "city" | "mountain";

export type PhotoDef = {
  /** Chemin relatif à public/ : une photo ("photos/x.jpg") ou une vidéo ("videos/x.mp4", jouée sans son). null = visuel de remplacement. */
  src: string | null;
  /** Point focal pour le recadrage "cover" (0..1). Centre par défaut. */
  focal?: Focal;
  /** Visuel de remplacement (public/placeholders/<id>.jpg) utilisé tant que src est null. */
  placeholder?: { kind: PlaceholderKind; colors: [string, string, string, string]; seed: number };
};

// ------------------------------------------------------------
//  PHOTOS ET VIDÉOS (album iCloud, classées par date)
//  Une photo : mets le fichier dans public/photos/ ; une vidéo : un extrait court (3 s)
//  dans public/videos/, il est joué sans son depuis son début.
//  focal = où se place le cadre dans l'image (x, y de 0 à 1 : 0 = bord gauche/haut, 1 = bord droit/bas).
//  En vertical, une photo horizontale ne montre qu'une bande : x choisit laquelle.
// ------------------------------------------------------------
export const PHOTOS = {
  m01: { src: "photos/m01.jpg" }, // janv.
  m02: { src: "photos/m02.jpg", focal: { x: 0.68, y: 0.5 } }, // janv.
  m03: { src: "photos/m03.jpg", focal: { x: 0.5, y: 0.45 } }, // févr.
  m04: { src: "photos/m04.jpg", focal: { x: 0.36, y: 0.62 } }, // févr.
  m05: { src: "videos/m05.mp4" }, // févr. (vidéo)
  m06: { src: "photos/m06.jpg", focal: { x: 0.5, y: 0.6 } }, // févr.
  m07: { src: "photos/m07.jpg" }, // mars
  m08: { src: "photos/m08.jpg" }, // avr.
  m09: { src: "videos/m09.mp4" }, // avr. (vidéo)
  m10: { src: "videos/m10.mp4" }, // mai (vidéo)
  m11: { src: "photos/m11.jpg", focal: { x: 0.45, y: 0.38 } }, // mai
  m12: { src: "photos/m12.jpg" }, // mai
  m13: { src: "photos/m13.jpg", focal: { x: 0.45, y: 0.5 } }, // mai
  m14: { src: "photos/m14.jpg", focal: { x: 0.45, y: 0.45 } }, // juin
  m15: { src: "photos/m15.jpg", focal: { x: 0.55, y: 0.6 } }, // juin
  m16: { src: "videos/m16.mp4" }, // juil. (vidéo)
  m17: { src: "photos/m17.jpg", focal: { x: 0.47, y: 0.55 } }, // juil.
  m18: { src: "photos/m18.jpg" }, // juil.
  m19: { src: "videos/m19.mp4" }, // août (vidéo)
  m20: { src: "photos/m20.jpg", focal: { x: 0.9, y: 0.6 } }, // août
  m21: { src: "photos/m21.jpg", focal: { x: 0.3, y: 0.45 } }, // nov.
  m22: { src: "videos/m22.mp4" }, // nov. (vidéo)
  m23: { src: "photos/m23.jpg", focal: { x: 0.5, y: 0.45 } }, // nov.
  m24: { src: "videos/m24.mp4" }, // nov. (vidéo)
  m25: { src: "photos/m25.jpg", focal: { x: 0.3, y: 0.35 } }, // déc.
} satisfies Record<string, PhotoDef>;

export type PhotoId = keyof typeof PHOTOS;

// ------------------------------------------------------------
//  LE FILM : les photos dans l'ordre où elles passent.
//  Au début les plans sont longs, puis ça accélère jusqu'à des coupes
//  très rapides sur le beat. Mets-en autant que tu veux (30 à 40 c'est bien),
//  une même photo peut revenir.
// ------------------------------------------------------------
export const SEQUENCE: PhotoId[] = [
  "m01", "m02", "m03", "m04", "m05", "m06", "m07", "m08", "m09", "m10", "m11", "m12", "m13",
  "m14", "m15", "m16", "m17", "m18", "m19", "m20", "m21", "m22", "m23", "m24", "m25",
];

/** Le drop (TIMELINE.wall → final) : tes meilleures photos en plein écran, une par beat,
 *  chacune avec un petit zoom qui claque. La première tient un peu plus longtemps (l'impact). */
export const DROP_PHOTOS: PhotoId[] = ["m17", "m11", "m22", "m18", "m21", "m19", "m20"];

/** Dernière photo, celle qui se referme sur le 1er janvier. */
export const FINAL_PHOTO: PhotoId = "m25";

// ------------------------------------------------------------
//  TRANSITIONS (choisies selon la durée du plan, à tour de rôle)
//    zoom   : on traverse l'image en zoomant         mask  : la suivante s'ouvre au centre
//    slide  : la suivante monte par-dessus           blur  : fondu flou
//    whip   : glissé rapide horizontal               whipV : glissé rapide vertical
//    strips : la suivante tombe en bandes            cut   : coupe sèche avec petit zoom
// ------------------------------------------------------------
export type Transition = "zoom" | "push" | "flash" | "mask" | "slide" | "blur" | "whip" | "whipV" | "strips" | "cut";
export const TRANSITIONS = {
  /** Plans longs (plus de 0,7 s). */
  slow: ["zoom", "flash", "blur", "whip"] as Transition[],
  /** Plans moyens (0,38 à 0,7 s). */
  medium: ["whip", "zoom", "flash", "whipV"] as Transition[],
  /** Plans courts. */
  fast: ["cut"] as Transition[],
  /** Durée du premier et du dernier plan (en proportion) : 1.15 et 0.24 = ça accélère ~5 fois. */
  firstShot: 1.15,
  lastShot: 0.24,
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
  /** Chemin relatif à public/, ex. "music/track.mp3". null = vidéo muette.
   *  "music/demo.mp3" = musique de démo composée pour ce montage (cinématique moderne : pulsation de synthé, impacts graves, batterie hybride, 120 BPM ; autres ambiances : scripts/demo-audio.py).
   *  Pour poster avec un son de la bibliothèque Instagram/TikTok : `npm run render -- --no-music`. */
  src: "music/demo.mp3" as string | null,
  /** Début de l'extrait dans le morceau, en secondes. */
  startFrom: 0,
  volume: 0.75,
  fadeIn: 0.3,
  fadeOut: 1.2,
};

// ------------------------------------------------------------
//  BRUITAGES : placés automatiquement aux moments clés
//  (tics du calendrier, ouverture, montée vers le drop, fermeture, 2027…).
//  Fichiers dans public/sfx/. volume 0 = aucun bruitage.
// ------------------------------------------------------------
/** Style du montage des photos :
 *  - "punchy" : coupes franches sur le beat dès le début, petit zoom qui claque
 *  - "fluide" : la caméra glisse d'une image à l'autre, plans un peu plus longs
 *  - "montee" : commence fluide, puis accélère jusqu'à des coupes sèches avant le drop
 *  - "film"   : transitions variées (zoom, flash chaud, fondu flou, whip) */
export const STYLE = "montee" as "punchy" | "fluide" | "montee" | "film";

export const STYLES = {
  punchy: { firstShot: 1.0, lastShot: 0.8 },
  fluide: { firstShot: 1.25, lastShot: 0.75 },
  montee: { firstShot: 1.7, lastShot: 0.3 },
  film: { firstShot: 1.15, lastShot: 0.24 },
};

/** Look « film » sur la partie photos : grain, vignettage, bandes cinéma (en horizontal),
 *  vidéos au ralenti. Mets grain à 0 ou bars à false pour les enlever. */
export const FILM = {
  /** true = images étalonnées (public/photos, public/videos, voir scripts/grade-media.sh) ;
   *  false = couleurs d'origine (public/media-src). */
  grade: false,
  /** Flashs de lumière chaude et secousses de caméra. */
  effects: false,
  grain: 0,
  vignette: 0,
  /** Bandes noires 2.39:1 en horizontal (en vertical elles tomberaient sous l'interface Instagram). */
  bars: false,
  /** Vitesse des vidéos (1 = normal, 0.6 = ralenti). */
  videoSpeed: 1,
};

export const SFX = {
  volume: 0.6,
  /** true = un whoosh à chaque transition entre les photos (désactivé : trop chargé). */
  transitions: false,
};

// ------------------------------------------------------------
//  COULEURS
// ------------------------------------------------------------
export const COLORS = {
  background: "#000000",
  surface: "#1C1C1E",
  text: "#FFFFFF",
  secondary: "#8E8E93",
  separator: "#2C2C2E",
  today: "#FFFFFF", // rond du 31 décembre
};

export const FONT_FAMILY = `"Inter", -apple-system, "SF Pro Display", "Helvetica Neue", sans-serif`;

// ------------------------------------------------------------
//  TIMELINE (secondes). Chaque valeur = début de la partie.
// ------------------------------------------------------------
export const TIMELINE = {
  fps: 60,
  calendar: 0, // le calendrier défile jusqu'au 31 décembre
  open: 3.0, // le 31 s'ouvre sur la première photo, puis les photos s'enchaînent
  wall: 19.0, // le drop : les meilleures photos en plein écran, une par beat (DROP_PHOTOS)
  final: 23.0, // dernière photo, plan lent
  close: 25.0, // elle se referme en rond : le 31 décembre 2026
  newYear: 26.4, // le calendrier défile jusqu'au 1er janvier 2027
  yearView: 27.4, // dézoom sur la vue Année « 2027 »
  end: 30.0,
}

// ------------------------------------------------------------
//  COUPES CALÉES SUR LA MUSIQUE
//  Par défaut, coupes régulières. Si `npm run beats` a analysé la musique,
//  chaque coupe est déplacée sur le beat le plus proche (snapToBeats).
//  Tu peux aussi forcer tes propres instants (en secondes) :
//    sequenceCuts: [3.0, 4.1, ...]   (un instant par photo de SEQUENCE)
// ------------------------------------------------------------
export const CUTS = {
  snapToBeats: true,
  /** Instants forcés, un par photo de SEQUENCE (le premier = TIMELINE.open). */
  sequenceCuts: null as number[] | null,
}
