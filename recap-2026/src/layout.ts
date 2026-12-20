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
  /** Mur de photos 3D. */
  grid: { tile: number; gap: number };
};

const vertical: Layout = {
  W: 1080,
  H: 1920,
  calendar: { padX: 56, navY: 290, weekdayY: 376, listTop: 440, monthTitleSize: 68, cellH: 150, numberSize: 50, monthGap: 80, zoom: 2.3 },
  grid: { tile: 330, gap: 22 },
};

const horizontal: Layout = {
  W: 1920,
  H: 1080,
  calendar: { padX: 420, navY: 46, weekdayY: 122, listTop: 176, monthTitleSize: 54, cellH: 108, numberSize: 40, monthGap: 56, zoom: 2.6 },
  grid: { tile: 300, gap: 20 },
};

export const LAYOUTS: Record<Format, Layout> = { vertical, horizontal };
