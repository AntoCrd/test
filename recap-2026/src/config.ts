/**
 * ============================================================
 *  RÉCAP 2026 : TOUT CE QUE TU PEUX MODIFIER EST ICI
 * ============================================================
 *  - Photos     : section PHOTOS (fichiers dans public/photos/)
 *  - Moments    : section MOMENTS (les photos de l'app Photos, avec date et lieu)
 *  - Best-of    : section SCENE_PHOTOS (montage rapide + mur de photos)
 *  - Fin        : section LOCKSCREEN (écran de verrouillage 23:59 → 00:00)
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

  // Photos en plus pour le best-of, le mur et le fond d'écran.
  best1: { src: null, placeholder: { kind: "sea", colors: ["#D8EBF2", "#86BCCF", "#5893AA", "#FFF2D6"], seed: 25 } },
  best2: { src: null, placeholder: { kind: "hills", colors: ["#F3E5D6", "#DBAC84", "#AE7752", "#FCEEDB"], seed: 27 } },
  best3: { src: null, placeholder: { kind: "city", colors: ["#E1E2EA", "#B2B4C6", "#80839C", "#F4ECDF"], seed: 22 } },
  best4: { src: null, placeholder: { kind: "mountain", colors: ["#E4EAF0", "#B4C3D1", "#8597A9", "#F8F4EC"], seed: 21 } },
} satisfies Record<string, PhotoDef>;

export type PhotoId = keyof typeof PHOTOS;

// ------------------------------------------------------------
//  MOMENTS : la partie "app Photos" (une photo plein écran à la fois).
//  `date` et `place` s'affichent en haut comme dans l'app.
//  `favorite: true` fait apparaître le cœur rempli sur cette photo.
//  Mets-en autant que tu veux : le temps est partagé à parts égales.
// ------------------------------------------------------------
export const MOMENTS: { photo: PhotoId; date: string; place: string; favorite?: boolean }[] = [
  { photo: "jan", date: "11 janvier 2026", place: "France" },
  { photo: "feb", date: "7 février 2026", place: "France" },
  { photo: "mar", date: "21 mars 2026", place: "France" },
  { photo: "apr", date: "18 avril 2026", place: "France" },
  { photo: "may", date: "9 mai 2026", place: "France" },
  { photo: "jun", date: "20 juin 2026", place: "France" },
  { photo: "jul", date: "14 juillet 2026", place: "France", favorite: true },
  { photo: "aug", date: "15 août 2026", place: "France" },
  { photo: "sep", date: "12 septembre 2026", place: "France" },
  { photo: "oct", date: "24 octobre 2026", place: "France" },
  { photo: "nov", date: "28 novembre 2026", place: "France" },
  { photo: "dec", date: "24 décembre 2026", place: "France" },
];

// ------------------------------------------------------------
//  BEST-OF ET MUR DE PHOTOS
// ------------------------------------------------------------
export const SCENE_PHOTOS = {
  /** Montage rapide plein écran (une coupe par beat). La dernière devient une tuile du mur. */
  bestOf: ["best1", "mar", "best2", "jun", "aug", "best3", "oct", "may", "best4", "sep", "feb", "jul", "nov", "best1", "dec"] as PhotoId[],
  /** Photos du mur (répétées si besoin pour remplir la grille). */
  wall: ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec", "best1", "best2", "best3", "best4"] as PhotoId[],
};

// ------------------------------------------------------------
//  FIN : écran de verrouillage. L'heure passe de 23:59 à 00:00.
// ------------------------------------------------------------
export const LOCKSCREEN = {
  /** Photo du fond d'écran (on zoome dessus depuis le mur). */
  wallpaper: "best1" as PhotoId,
  before: { date: "jeudi 31 décembre", time: "23:59" },
  after: { date: "vendredi 1 janvier", time: "00:00" },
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
  surface: "#1C1C1E", // gris iOS sombre
  text: "#FFFFFF",
  secondary: "#8E8E93",
  separator: "#2C2C2E",
  today: "#FFFFFF", // rond du 31 décembre
  accent: "#0A84FF", // bleu iOS (bouton "Modifier")
};

export const FONT_FAMILY = `"Inter", -apple-system, "SF Pro Display", "Helvetica Neue", sans-serif`;

// ------------------------------------------------------------
//  TIMELINE (secondes). Chaque valeur = début de la scène.
// ------------------------------------------------------------
export const TIMELINE = {
  fps: 60,
  calendar: 0, // le calendrier défile de janvier au 31 décembre
  photos: 3.0, // le 31 s'ouvre sur l'app Photos ; on fait défiler les moments
  bestOf: 15.2, // montage rapide plein écran
  wall: 18.0, // dézoom sur le mur de photos
  lock: 20.2, // zoom sur le fond d'écran -> écran de verrouillage
  newYear: 24.6, // 23:59 -> 00:00
  outro: 28.3, // déverrouillage puis retour au calendrier (boucle)
  end: 30.0,
};

// ------------------------------------------------------------
//  COUPES CALÉES SUR LA MUSIQUE
//  Par défaut, coupes régulières. Si `npm run beats` a analysé la musique,
//  chaque coupe est déplacée sur le beat le plus proche (snapToBeats).
//  Tu peux aussi forcer tes propres instants (en secondes) :
//    momentCuts: [3.0, 4.0, ...]  (une valeur par moment)
//    bestOfCuts: [15.2, 15.4, ...] (une valeur par photo du best-of)
// ------------------------------------------------------------
export const CUTS = {
  snapToBeats: true,
  momentCuts: null as number[] | null,
  bestOfCuts: null as number[] | null,
};
