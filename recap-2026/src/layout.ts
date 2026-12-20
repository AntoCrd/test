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
  carousel: { card: Rect; spacing: number; sideScale: number; labelY: number; labelSize: number; yearSize: number };
  bento: { titleY: number; titleSize: number; hero: Rect; tiles: { kind: "stat" | "photo"; index: number; rect: Rect }[]; statSize: number; statLabelSize: number };
  mosaic: { cols: number; rows: number; gap: number };
  ending: { cx: number; cy: number; bigSize: number; smallSize: number; maxW: number };
};

const vertical: Layout = {
  W: 1080,
  H: 1920,
  calendar: { padX: 56, navY: 290, weekdayY: 376, listTop: 440, monthTitleSize: 68, cellH: 150, numberSize: 50, monthGap: 80, zoom: 2.3 },
  pop: { w: 760, h: 950 },
  // carte centrale 3:4, voisines qui dépassent sur les côtés
  carousel: { card: { x: 150, y: 330, w: 780, h: 1040 }, spacing: 820, sideScale: 0.86, labelY: 1430, labelSize: 120, yearSize: 38 },
  bento: {
    titleY: 280,
    titleSize: 76,
    hero: { x: 60, y: 400, w: 468, h: 620 },
    tiles: [
      { kind: "stat", index: 0, rect: { x: 552, y: 400, w: 468, h: 298 } },
      { kind: "stat", index: 1, rect: { x: 552, y: 722, w: 468, h: 298 } },
      { kind: "photo", index: 0, rect: { x: 60, y: 1044, w: 468, h: 298 } },
      { kind: "stat", index: 2, rect: { x: 552, y: 1044, w: 468, h: 298 } },
      { kind: "photo", index: 1, rect: { x: 60, y: 1366, w: 304, h: 290 } },
      { kind: "photo", index: 2, rect: { x: 388, y: 1366, w: 632, h: 290 } },
    ],
    statSize: 150,
    statLabelSize: 40,
  },
  mosaic: { cols: 4, rows: 7, gap: 10 },
  ending: { cx: 540, cy: 960, bigSize: 210, smallSize: 40, maxW: 960 },
};

const horizontal: Layout = {
  W: 1920,
  H: 1080,
  calendar: { padX: 420, navY: 46, weekdayY: 122, listTop: 176, monthTitleSize: 54, cellH: 108, numberSize: 40, monthGap: 56, zoom: 2.6 },
  pop: { w: 560, h: 700 },
  carousel: { card: { x: 690, y: 70, w: 540, h: 720 }, spacing: 580, sideScale: 0.84, labelY: 830, labelSize: 96, yearSize: 32 },
  bento: {
    titleY: 64,
    titleSize: 64,
    hero: { x: 80, y: 170, w: 600, h: 846 },
    tiles: [
      { kind: "stat", index: 0, rect: { x: 704, y: 170, w: 560, h: 411 } },
      { kind: "photo", index: 0, rect: { x: 1288, y: 170, w: 552, h: 411 } },
      { kind: "photo", index: 1, rect: { x: 704, y: 605, w: 560, h: 411 } },
      { kind: "stat", index: 1, rect: { x: 1288, y: 605, w: 264, h: 411 } },
      { kind: "stat", index: 2, rect: { x: 1576, y: 605, w: 264, h: 411 } },
    ],
    statSize: 140,
    statLabelSize: 36,
  },
  mosaic: { cols: 6, rows: 4, gap: 10 },
  ending: { cx: 960, cy: 540, bigSize: 220, smallSize: 40, maxW: 1700 },
};

export const LAYOUTS: Record<Format, Layout> = { vertical, horizontal };
