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
  /** Chemin relatif à public/, ex. "photos/janvier.jpg". null = visuel de remplacement. */
  src: string | null;
  /** Point focal pour le recadrage "cover" (0..1). Centre par défaut. */
  focal?: Focal;
  /** Visuel de remplacement (public/placeholders/<id>.jpg) utilisé tant que src est null. */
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

  // Photos en plus pour le montage.
  best1: { src: null, placeholder: { kind: "sea", colors: ["#D8EBF2", "#86BCCF", "#5893AA", "#FFF2D6"], seed: 25 } },
  best2: { src: null, placeholder: { kind: "hills", colors: ["#F3E5D6", "#DBAC84", "#AE7752", "#FCEEDB"], seed: 27 } },
  best3: { src: null, placeholder: { kind: "city", colors: ["#E1E2EA", "#B2B4C6", "#80839C", "#F4ECDF"], seed: 22 } },
  best4: { src: null, placeholder: { kind: "mountain", colors: ["#E4EAF0", "#B4C3D1", "#8597A9", "#F8F4EC"], seed: 21 } },
} satisfies Record<string, PhotoDef>;

export type PhotoId = keyof typeof PHOTOS;

// ------------------------------------------------------------
//  LE FILM : les photos dans l'ordre où elles passent.
//  Au début les plans sont longs, puis ça accélère jusqu'à des coupes
//  très rapides sur le beat. Mets-en autant que tu veux (30 à 40 c'est bien),
//  une même photo peut revenir.
// ------------------------------------------------------------
export const SEQUENCE: PhotoId[] = [
  "jan", "feb", "mar", "apr", "may", "jun", "jul", "aug",
  "sep", "oct", "nov", "best1", "best2", "best3", "best4", "jan",
  "mar", "may", "jul", "sep", "nov", "feb", "apr", "jun",
  "aug", "oct", "best1", "best2", "best3", "best4", "jul", "may",
  "jun", "aug",
];

/** Le drop (TIMELINE.wall → final) : tes meilleures photos en plein écran, une par beat,
 *  chacune avec un petit zoom qui claque. La première tient un peu plus longtemps (l'impact). */
export const DROP_PHOTOS: PhotoId[] = ["best1", "jul", "best2", "aug", "best4", "jun", "may"];

/** Dernière photo, celle qui se referme sur le 1er janvier. */
export const FINAL_PHOTO: PhotoId = "best3";

// ------------------------------------------------------------
//  TRANSITIONS (choisies selon la durée du plan, à tour de rôle)
//    zoom   : on traverse l'image en zoomant         mask  : la suivante s'ouvre au centre
//    slide  : la suivante monte par-dessus           blur  : fondu flou
//    whip   : glissé rapide horizontal               whipV : glissé rapide vertical
//    strips : la suivante tombe en bandes            cut   : coupe sèche avec petit zoom
// ------------------------------------------------------------
export type Transition = "zoom" | "mask" | "slide" | "blur" | "whip" | "whipV" | "strips" | "cut";
export const TRANSITIONS = {
  /** Plans longs (plus de 0,7 s). */
  slow: ["zoom", "mask", "slide", "blur"] as Transition[],
  /** Plans moyens (0,38 à 0,7 s). */
  medium: ["whip", "strips", "zoom", "whipV", "mask"] as Transition[],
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
