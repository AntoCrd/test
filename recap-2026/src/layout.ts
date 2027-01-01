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
  /** Vue Année de la fin (année + 12 petits mois). */
  year: { padX: number; titleY: number; titleSize: number; top: number; cols: number; colGap: number; rowGap: number; nameSize: number; numSize: number; rowH: number };
  /** Écran verrouillé de la fin. */
  lock: { dateY: number; dateSize: number; clockY: number; clockSize: number; notifY: number; notifW: number; u: number };
};

const vertical: Layout = {
  W: 1080,
  H: 1920,
  calendar: { padX: 56, navY: 290, weekdayY: 376, listTop: 440, monthTitleSize: 68, cellH: 150, numberSize: 50, monthGap: 80, zoom: 2.3 },
  year: { padX: 50, titleY: 290, titleSize: 118, top: 480, cols: 3, colGap: 34, rowGap: 34, nameSize: 30, numSize: 18, rowH: 37 },
  lock: { dateY: 662, dateSize: 58, clockY: 722, clockSize: 300, notifY: 1130, notifW: 984, u: 1 },
};

const horizontal: Layout = {
  W: 1920,
  H: 1080,
  calendar: { padX: 420, navY: 46, weekdayY: 122, listTop: 176, monthTitleSize: 54, cellH: 108, numberSize: 40, monthGap: 56, zoom: 2.6 },
  year: { padX: 110, titleY: 60, titleSize: 108, top: 252, cols: 6, colGap: 32, rowGap: 34, nameSize: 30, numSize: 19, rowH: 46 },
  lock: { dateY: 290, dateSize: 46, clockY: 338, clockSize: 240, notifY: 660, notifW: 820, u: 0.84 },
};

export const LAYOUTS: Record<Format, Layout> = { vertical, horizontal };
