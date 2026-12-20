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
  pop: { w: number; h: number };
  months: { mode: "sidebar" | "strip"; panel: Rect; photo: Rect; rowH: number; thumb: number; labelSize: number };
  chapter: { photo: Rect; textX: number; textY: number; titleSize: number; subtitleSize: number; badgeSize: number };
  mosaic: { cols: number; rows: number; gap: number };
  ending: { cx: number; cy: number; bigSize: number; smallSize: number; maxW: number };
};

const vertical: Layout = {
  W: 1080,
  H: 1920,
  calendar: { padX: 56, navY: 290, weekdayY: 376, listTop: 440, monthTitleSize: 68, cellH: 150, numberSize: 50, monthGap: 80, zoom: 2.3 },
  pop: { w: 760, h: 950 },
  months: { mode: "strip", panel: { x: 0, y: 272, w: 1080, h: 200 }, photo: { x: 60, y: 500, w: 960, h: 1160 }, rowH: 176, thumb: 112, labelSize: 30 },
  chapter: { photo: { x: 60, y: 272, w: 960, h: 960 }, textX: 64, textY: 1300, titleSize: 190, subtitleSize: 52, badgeSize: 36 },
  mosaic: { cols: 4, rows: 7, gap: 10 },
  ending: { cx: 540, cy: 960, bigSize: 210, smallSize: 40, maxW: 960 },
};

const horizontal: Layout = {
  W: 1920,
  H: 1080,
  calendar: { padX: 420, navY: 46, weekdayY: 122, listTop: 176, monthTitleSize: 54, cellH: 108, numberSize: 40, monthGap: 56, zoom: 2.6 },
  pop: { w: 560, h: 700 },
  months: { mode: "sidebar", panel: { x: 72, y: 72, w: 500, h: 936 }, photo: { x: 620, y: 72, w: 1228, h: 936 }, rowH: 108, thumb: 76, labelSize: 34 },
  chapter: { photo: { x: 72, y: 72, w: 860, h: 936 }, textX: 1020, textY: 380, titleSize: 180, subtitleSize: 52, badgeSize: 36 },
  mosaic: { cols: 6, rows: 4, gap: 10 },
  ending: { cx: 960, cy: 540, bigSize: 220, smallSize: 40, maxW: 1700 },
};

export const LAYOUTS: Record<Format, Layout> = { vertical, horizontal };
