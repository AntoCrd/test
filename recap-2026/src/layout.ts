/**
 * Mise en page propre à chaque format (en pixels).
 * Le vertical garde 250 px libres en haut et en bas (interface Instagram/TikTok)
 * pour tout ce qui est texte ou interface.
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
  /** Bandes cinéma : hauteur de chaque bande noire (haut et bas). */
  bars: number;
  /** Légende des plans. inBar = dans la bande du bas (cinéma), sinon dans l'image. */
  caption: { x: number; y: number; size: number; smallSize: number; inBar: boolean };
  /** Cartons (titre, minuit, fin) : centre et tailles. */
  card: { cy: number; titleSize: number; smallSize: number; clockSize: number };
};

const vertical: Layout = {
  W: 1080,
  H: 1920,
  calendar: { padX: 56, navY: 290, weekdayY: 376, listTop: 440, monthTitleSize: 68, cellH: 150, numberSize: 50, monthGap: 80, zoom: 2.3 },
  bars: 285, // image 1080x1350 (4:5), dans la zone visible d'Instagram
  caption: { x: 72, y: 1500, size: 76, smallSize: 22, inBar: false },
  card: { cy: 960, titleSize: 300, smallSize: 26, clockSize: 300 },
};

const horizontal: Layout = {
  W: 1920,
  H: 1080,
  calendar: { padX: 420, navY: 46, weekdayY: 122, listTop: 176, monthTitleSize: 54, cellH: 108, numberSize: 40, monthGap: 56, zoom: 2.6 },
  bars: 138, // image 1920x804 (scope 2.39:1)
  caption: { x: 0, y: 1012, size: 52, smallSize: 18, inBar: true },
  card: { cy: 540, titleSize: 260, smallSize: 22, clockSize: 250 },
};

export const LAYOUTS: Record<Format, Layout> = { vertical, horizontal };
