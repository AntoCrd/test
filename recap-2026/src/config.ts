/**
 * ============================================================
 *  RÉCAP 2026 : TOUT CE QUE TU PEUX MODIFIER EST ICI
 * ============================================================
 *  - Photos     : section PHOTOS (fichiers dans public/photos/)
 *  - Mois       : section MONTHS
 *  - Chapitres  : section CHAPTERS (les saisons, ou ce que tu veux)
 *  - Fin        : section ENDING (+ SIGNATURE)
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

  // Photos des chapitres (saisons). Tu peux aussi réutiliser les photos des mois.
  winter1: { src: null, placeholder: { kind: "mountain", colors: ["#E4EAF0", "#B4C3D1", "#8597A9", "#F8F4EC"], seed: 21 } },
  winter2: { src: null, placeholder: { kind: "city", colors: ["#E1E2EA", "#B2B4C6", "#80839C", "#F4ECDF"], seed: 22 } },
  spring1: { src: null, placeholder: { kind: "hills", colors: ["#EAF0E2", "#C3D5AE", "#93AE7C", "#FBF5E1"], seed: 23 } },
  spring2: { src: null, placeholder: { kind: "hills", colors: ["#F4E8EA", "#DDBFC2", "#B38E92", "#FDF4E6"], seed: 24 } },
  summer1: { src: null, placeholder: { kind: "sea", colors: ["#D8EBF2", "#86BCCF", "#5893AA", "#FFF2D6"], seed: 25 } },
  summer2: { src: null, placeholder: { kind: "sea", colors: ["#F6E5D2", "#E5BC93", "#BE8D62", "#FFF6E4"], seed: 26 } },
  autumn1: { src: null, placeholder: { kind: "hills", colors: ["#F3E5D6", "#DBAC84", "#AE7752", "#FCEEDB"], seed: 27 } },
  autumn2: { src: null, placeholder: { kind: "city", colors: ["#EEE6DD", "#CDB59C", "#9F8466", "#FAF0E0"], seed: 28 } },

} satisfies Record<string, PhotoDef>;

export type PhotoId = keyof typeof PHOTOS;

// ------------------------------------------------------------
//  MOIS (barre latérale style Photos), une photo par mois
// ------------------------------------------------------------
export const MONTHS: { label: string; short: string; photo: PhotoId }[] = [
  { label: "Janvier", short: "Jan", photo: "jan" },
  { label: "Février", short: "Fév", photo: "feb" },
  { label: "Mars", short: "Mar", photo: "mar" },
  { label: "Avril", short: "Avr", photo: "apr" },
  { label: "Mai", short: "Mai", photo: "may" },
  { label: "Juin", short: "Juin", photo: "jun" },
  { label: "Juillet", short: "Juil", photo: "jul" },
  { label: "Août", short: "Août", photo: "aug" },
  { label: "Septembre", short: "Sep", photo: "sep" },
  { label: "Octobre", short: "Oct", photo: "oct" },
  { label: "Novembre", short: "Nov", photo: "nov" },
  { label: "Décembre", short: "Déc", photo: "dec" },
];

// ------------------------------------------------------------
//  CHAPITRES : cartes enchaînées entre TIMELINE.chapters et TIMELINE.mosaic
//  (temps réparti à parts égales). Par défaut les 4 saisons, mais tu peux
//  mettre des lieux ("Bretagne"), des moments ("Le permis"), etc.
//  Le titre est surligné en jaune. badge: "" pour masquer la pastille.
// ------------------------------------------------------------
export const CHAPTERS: { title: string; subtitle: string; badge: string; photos: PhotoId[] }[] = [
  { title: "Hiver", subtitle: "Janvier – Mars", badge: "Favoris", photos: ["winter1", "winter2"] },
  { title: "Printemps", subtitle: "Avril – Juin", badge: "Favoris", photos: ["spring1", "spring2"] },
  { title: "Été", subtitle: "Juillet – Septembre", badge: "Favoris", photos: ["summer1", "summer2"] },
  { title: "Automne", subtitle: "Octobre – Décembre", badge: "Favoris", photos: ["autumn1", "autumn2"] },
];

// ------------------------------------------------------------
//  AUTRES PHOTOS
// ------------------------------------------------------------
export const SCENE_PHOTOS = {
  /** Photo qui sort du 31 décembre (et qui devient la grande photo de Janvier). */
  pop: "jan" as PhotoId,
  /** Photos de la mosaïque finale (répétées si besoin pour remplir la grille). */
  mosaic: ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec", "winter1", "spring1", "summer1", "autumn1", "winter2", "spring2", "summer2", "autumn2"] as PhotoId[],
};

// ------------------------------------------------------------
//  FIN : cartes de texte sur la mosaïque assombrie, enchaînées
//  entre TIMELINE.ending et TIMELINE.outro.
//  `highlight` = mot surligné en jaune (optionnel).
// ------------------------------------------------------------
export const ENDING: { small?: string; big: string; highlight?: string }[] = [
  { small: "JAN – DÉC", big: "2026" },
  { big: "2026 DONE !" },
  { big: "Otw to 2027", highlight: "2027" },
];
/** Signature discrète sous la dernière carte ("" pour masquer). */
export const SIGNATURE = "@tonpseudo";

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
  background: "#000000", // fond noir
  surface: "#1C1C1E", // cartes / barre latérale (gris iOS sombre)
  surface2: "#2C2C2E",
  text: "#FFFFFF",
  secondary: "#8E8E93",
  separator: "#2C2C2E",
  highlighter: "#FFE45C", // surligneur jaune (le texte surligné passe en noir)
  selection: "#FFFFFF", // mois actif (pastille blanche, texte noir)
  today: "#FFFFFF", // rond du 31 décembre
};

export const FONT_FAMILY = `"Inter", -apple-system, "SF Pro Display", "Helvetica Neue", sans-serif`;

// ------------------------------------------------------------
//  TIMELINE (secondes). Chaque valeur = début de la scène.
// ------------------------------------------------------------
export const TIMELINE = {
  fps: 60,
  calendar: 0, // le calendrier défile de janvier au 31 décembre
  pop: 3.0, // la photo sort du 31
  months: 4.4, // défilement des mois
  chapters: 11.4, // cartes chapitres (saisons)
  mosaic: 16.0, // mosaïque de toutes les photos
  ending: 20.0, // textes de fin sur la mosaïque assombrie
  outro: 27.6, // fondu au noir puis retour au calendrier (boucle)
  end: 30.0,
};

// ------------------------------------------------------------
//  COUPES CALÉES SUR LA MUSIQUE
//  Par défaut, coupes régulières. Si `npm run beats` a analysé la musique,
//  chaque coupe est déplacée sur le beat le plus proche (snapToBeats).
//  Tu peux aussi forcer tes propres instants (en secondes) :
//    monthCuts: [4.3, 4.9, 5.4, ...]   (12 valeurs)
// ------------------------------------------------------------
export const CUTS = {
  snapToBeats: true,
  /** Délai avant la 1re coupe de mois (la sidebar finit d'arriver). */
  monthsLead: 0.35,
  monthCuts: null as number[] | null,
  /** Instants des changements de photo dans les chapitres (sinon répartis). */
  chapterCuts: null as number[] | null,
};
