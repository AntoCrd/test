/**
 * ============================================================
 *  RÉCAP 2026 : TOUT CE QUE TU PEUX MODIFIER EST ICI
 * ============================================================
 *  - Photos     : section PHOTOS (fichiers dans public/photos/)
 *  - Textes     : section TEXTS (titre, signature, chiffres)
 *  - Cartes     : section CARDS (une carte par mois, avec lieu)
 *  - Montage    : section MONTAGE (photos + cartons façon bande-annonce)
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
//  TEXTES
// ------------------------------------------------------------
export const TEXTS = {
  /** Petit texte au-dessus du gros "2026" d'ouverture. */
  kicker: "UN FILM DE TON NOM",
  title: "2026",
  /** À la fin, le dernier chiffre roule pour afficher cette année. */
  next: "2027",
  /** Petit texte au-dessus de "2027" une fois le chiffre roulé. */
  endKicker: "LA SUITE EN",
  /** Ta signature, en bas à la fin (pseudo Insta, nom…). */
  handle: "@ton.pseudo",
};

// ------------------------------------------------------------
//  CARTES : une photo par mois = un chapitre, elles s'empilent en 3D.
//  `label` = le gros mot derrière la carte, `place` = petit texte dessous
//  ("CHAPITRE 05 · FRANCE").
// ------------------------------------------------------------
export const CARDS: { photo: PhotoId; label: string; place: string }[] = [
  { photo: "jan", label: "Janvier", place: "France" },
  { photo: "feb", label: "Février", place: "France" },
  { photo: "mar", label: "Mars", place: "France" },
  { photo: "apr", label: "Avril", place: "France" },
  { photo: "may", label: "Mai", place: "France" },
  { photo: "jun", label: "Juin", place: "France" },
  { photo: "jul", label: "Juillet", place: "France" },
  { photo: "aug", label: "Août", place: "France" },
  { photo: "sep", label: "Septembre", place: "France" },
  { photo: "oct", label: "Octobre", place: "France" },
  { photo: "nov", label: "Novembre", place: "France" },
  { photo: "dec", label: "Décembre", place: "France" },
];

// ------------------------------------------------------------
//  MONTAGE FAÇON BANDE-ANNONCE : coupes rapides sur le beat,
//  entrecoupées de cartons noirs avec un mot en gros.
//  `titles[i].at` = position du carton dans la suite de photos
//  (0 = avant la 1re photo, 5 = après la 5e…).
// ------------------------------------------------------------
export const MONTAGE = {
  photos: ["best1", "mar", "best2", "jun", "aug", "best3", "oct", "may", "best4", "sep", "feb", "jul", "nov", "best1", "dec"] as PhotoId[],
  titles: [
    { text: "Une année", at: 0 },
    { text: "Douze chapitres", at: 5 },
    { text: "Un seul film", at: 10 },
  ],
  /** Durée d'un carton par rapport à celle d'une photo. */
  titleWeight: 2.6,
};

// ------------------------------------------------------------
//  CHIFFRES : défilent sur le mur de photos.
// ------------------------------------------------------------
export const STATS: { value: number; label: string }[] = [
  { value: 365, label: "jours" },
  { value: 8760, label: "heures" },
  { value: 525600, label: "minutes" },
];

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
  open: 3.0, // gros "2026" rempli de photos, puis on plonge dedans
  cards: 5.6, // les 12 mois en cartes qui s'empilent
  montage: 13.0, // montage façon bande-annonce sur les beats
  grid: 18.2, // mur de photos en 3D + chiffres
  finale: 22.0, // retour du "2026"
  roll: 24.0, // le 6 roule en 7
  outro: 28.0, // sortie, puis retour au calendrier (boucle)
  end: 30.0,
};

// ------------------------------------------------------------
//  COUPES CALÉES SUR LA MUSIQUE
//  Par défaut, coupes régulières. Si `npm run beats` a analysé la musique,
//  chaque coupe est déplacée sur le beat le plus proche (snapToBeats).
//  Tu peux aussi forcer tes propres instants (en secondes) :
//    cardCuts: [5.6, 6.2, ...]       (un instant par carte)
//    montageCuts: [13.0, 13.3, ...]  (un instant par plan du montage, cartons compris)
// ------------------------------------------------------------
export const CUTS = {
  snapToBeats: true,
  cardCuts: null as number[] | null,
  montageCuts: null as number[] | null,
};
