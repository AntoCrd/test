/**
 * Mise en page propre à chaque format (en pixels).
 * Le vertical garde 250 px libres en haut et en bas (interface Instagram/TikTok)
 * pour tout ce qui est texte.
 */
export type Format = "vertical" | "horizontal";
export type Rect = { x: number; y: number; w: number; h: number };

export type Layout = {
  W: number;
  H: number;
  calendar: {
    padX: number; // marge gauche/droite de la grille
    navY: number; // barre "2026"
    weekdayY: number; // ligne L M M J V S D
    listTop: number; // début de la liste des mois
    monthTitleSize: number;
    cellH: number;
    numberSize: number;
    monthGap: number;
    zoom: number; // zoom final sur le 31
  };
  /** Gros chiffres "2026" remplis de photos : centre, taille, chasse d'un chiffre (en em). */
  type: { cy: number; size: number; adv: number; kickerSize: number };
  /** Cartes empilées : taille, centre, rayon ; gros mot derrière ; petit texte dessous. */
  card: { w: number; h: number; cx: number; cy: number; radius: number; wordCy: number; wordMax: number; labelY: number; labelSize: number };
  /** Mots du montage. */
  montageWord: number;
  /** Mur de photos 3D. */
  grid: { tile: number; gap: number };
  /** Chiffres sur le mur. */
  stat: { cy: number; size: number; labelSize: number };
  /** Signature de fin (centre vertical). */
  handleY: number;
};

const vertical: Layout = {
  W: 1080,
  H: 1920,
  calendar: { padX: 56, navY: 290, weekdayY: 376, listTop: 440, monthTitleSize: 68, cellH: 150, numberSize: 50, monthGap: 80, zoom: 2.3 },
  type: { cy: 960, size: 400, adv: 0.62, kickerSize: 28 },
  card: { w: 720, h: 900, cx: 540, cy: 1115, radius: 44, wordCy: 545, wordMax: 250, labelY: 1632, labelSize: 26 },
  montageWord: 132,
  grid: { tile: 330, gap: 22 },
  stat: { cy: 960, size: 380, labelSize: 44 },
  handleY: 1560,
};

const horizontal: Layout = {
  W: 1920,
  H: 1080,
  calendar: { padX: 420, navY: 46, weekdayY: 122, listTop: 176, monthTitleSize: 54, cellH: 108, numberSize: 40, monthGap: 56, zoom: 2.6 },
  type: { cy: 560, size: 500, adv: 0.62, kickerSize: 26 },
  card: { w: 470, h: 588, cx: 960, cy: 560, radius: 34, wordCy: 540, wordMax: 330, labelY: 920, labelSize: 22 },
  montageWord: 230,
  grid: { tile: 300, gap: 20 },
  stat: { cy: 540, size: 400, labelSize: 44 },
  handleY: 960,
};

export const LAYOUTS: Record<Format, Layout> = { vertical, horizontal };
