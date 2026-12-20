/**
 * ============================================================
 *  RÉCAP 2026 : TOUT CE QUE TU PEUX MODIFIER EST ICI
 * ============================================================
 *  - Photos     : section PHOTOS (fichiers dans public/photos/)
 *  - Mois       : section MONTHS
 *  - Chapitres  : section CHAPTERS (les saisons, ou ce que tu veux)
 *  - Post final : section POST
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

  avatar: { src: null, placeholder: { kind: "hills", colors: ["#E7E3DC", "#C4B9A8", "#968773", "#FFF4E2"], seed: 41 } },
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
  /** Photo qui sort de la case du 31 (et qui devient la grande photo de Janvier). */
  pop: "jan" as PhotoId,
  /** Photo à côté du titre "2026". */
  title: "dec" as PhotoId,
  /** Photo dans le rond, sur la bande orange. */
  circle: "jul" as PhotoId,
  /** Photos de la mosaïque (répétées si besoin pour remplir la grille). */
  mosaic: ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec", "winter1", "spring1", "summer1", "autumn1", "winter2", "spring2", "summer2", "autumn2"] as PhotoId[],
};

// ------------------------------------------------------------
//  POST DE FIN
// ------------------------------------------------------------
export const POST = {
  name: "Ton Nom",
  handle: "@tonpseudo",
  verified: true,
  time: "à l'instant",
  avatar: "avatar" as PhotoId,
  /** Texte du post. Le mot `highlight` est surligné en jaune. */
  text: "2026 DONE ! Otw to 2027",
  highlight: "2027",
};

// ------------------------------------------------------------
//  CALENDRIER (scène d'ouverture)
// ------------------------------------------------------------
export const CALENDAR = {
  year: 2026,
  monthIndex: 11, // 0 = janvier ... 11 = décembre
  monthLabel: "Décembre",
  day: 31,
  weekdays: ["L", "M", "M", "J", "V", "S", "D"],
  weekStartsOnMonday: true,
};

export const TITLE = {
  small: "JAN – DEC",
  big: "2026", // le premier "0" est remplacé par le point rouge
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
  background: "#F2F2F7", // gris très clair iOS
  surface: "#FFFFFF",
  text: "#0A0A0A",
  secondary: "#8E8E93",
  separator: "#E5E5EA",
  red: "#FF3B30", // le point
  orange: "#FF5A1F", // la bande finale
  highlighter: "#FFE45C", // surligneur jaune
  selection: "#0A0A0A", // mois actif
  black: "#000000",
};

export const FONT_FAMILY = `"Inter", -apple-system, "SF Pro Display", "Helvetica Neue", sans-serif`;

// ------------------------------------------------------------
//  TIMELINE (secondes). Chaque valeur = début de la scène.
// ------------------------------------------------------------
export const TIMELINE = {
  fps: 60,
  calendar: 0, // zoom sur le 31 + rond rouge
  pop: 2.0, // la photo sort de la case
  months: 4.0, // défilement des mois
  chapters: 11.0, // cartes chapitres (saisons)
  mosaic: 15.0, // flou + mosaïque
  contract: 17.0, // la mosaïque devient un point rouge
  title: 19.0, // JAN – DEC / 2026
  band: 20.0, // bande orange + rond photo
  post: 23.0, // dézoom sur le post
  outro: 27.0, // zoom dans la bande orange puis boucle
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
  /** Instants des changements de photo dans les lieux (sinon répartis). */
  chapterCuts: null as number[] | null,
};
