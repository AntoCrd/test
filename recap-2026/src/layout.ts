/**
 * Mise en page propre à chaque format (en pixels).
 * Le vertical garde 250 px libres en haut et en bas (interface Instagram/TikTok).
 */
export type Format = "vertical" | "horizontal";
export type Rect = { x: number; y: number; w: number; h: number };

export type Layout = {
  W: number;
  H: number;
  safeTop: number;
  safeBottom: number;
  calendar: {
    padX: number;
    titleY: number;
    titleSize: number;
    yearSize: number;
    weekdayY: number;
    gridY: number;
    cellH: number;
    numberSize: number;
    zoom: number;
  };
  pop: { w: number; h: number };
  months: {
    mode: "sidebar" | "strip";
    panel: Rect;
    photo: Rect;
    rowH: number;
    thumb: number;
    labelSize: number;
  };
  location: {
    photo: Rect;
    textX: number;
    textY: number;
    titleSize: number;
    subtitleSize: number;
    badgeSize: number;
  };
  mosaic: { cols: number; rows: number; gap: number };
  title: { photo: Rect; photoRotate: number; cx: number; cy: number; size: number; smallSize: number };
  post: {
    card: Rect;
    media: Rect;
    mode: "stack" | "columns";
    pad: number;
    avatar: number;
    nameSize: number;
    textSize: number;
    column: Rect; // zone du texte (header + texte + actions)
  };
  art: { bandRatio: number; circleRatio: number; outroPoint: { x: number; y: number } };
};

const vertical: Layout = {
  W: 1080,
  H: 1920,
  safeTop: 250,
  safeBottom: 250,
  calendar: { padX: 56, titleY: 380, titleSize: 112, yearSize: 52, weekdayY: 600, gridY: 670, cellH: 196, numberSize: 64, zoom: 2.5 },
  pop: { w: 760, h: 950 },
  months: { mode: "strip", panel: { x: 0, y: 272, w: 1080, h: 200 }, photo: { x: 60, y: 500, w: 960, h: 1160 }, rowH: 176, thumb: 112, labelSize: 30 },
  location: { photo: { x: 60, y: 272, w: 960, h: 960 }, textX: 64, textY: 1290, titleSize: 200, subtitleSize: 54, badgeSize: 38 },
  mosaic: { cols: 4, rows: 7, gap: 12 },
  title: { photo: { x: 300, y: 300, w: 480, h: 600 }, photoRotate: -4, cx: 540, cy: 1280, size: 300, smallSize: 52 },
  post: {
    mode: "stack",
    card: { x: 56, y: 262, w: 968, h: 1396 },
    pad: 44,
    avatar: 104,
    nameSize: 44,
    textSize: 60,
    media: { x: 100, y: 552, w: 880, h: 960 },
    column: { x: 100, y: 306, w: 880, h: 1308 },
  },
  art: { bandRatio: 0.3, circleRatio: 0.52, outroPoint: { x: 0.5, y: 0.87 } },
};

const horizontal: Layout = {
  W: 1920,
  H: 1080,
  safeTop: 0,
  safeBottom: 0,
  calendar: { padX: 100, titleY: 70, titleSize: 96, yearSize: 48, weekdayY: 220, gridY: 280, cellH: 150, numberSize: 52, zoom: 2.6 },
  pop: { w: 560, h: 700 },
  months: { mode: "sidebar", panel: { x: 72, y: 72, w: 500, h: 936 }, photo: { x: 620, y: 72, w: 1228, h: 936 }, rowH: 108, thumb: 76, labelSize: 34 },
  location: { photo: { x: 72, y: 72, w: 860, h: 936 }, textX: 1020, textY: 330, titleSize: 200, subtitleSize: 54, badgeSize: 38 },
  mosaic: { cols: 6, rows: 4, gap: 12 },
  title: { photo: { x: 150, y: 250, w: 460, h: 580 }, photoRotate: -4, cx: 1200, cy: 560, size: 300, smallSize: 50 },
  post: {
    mode: "columns",
    card: { x: 120, y: 90, w: 1680, h: 900 },
    pad: 44,
    avatar: 110,
    nameSize: 44,
    textSize: 96,
    media: { x: 164, y: 134, w: 812, h: 812 },
    column: { x: 1036, y: 154, w: 700, h: 772 },
  },
  art: { bandRatio: 0.3, circleRatio: 0.5, outroPoint: { x: 0.5, y: 0.87 } },
};

export const LAYOUTS: Record<Format, Layout> = { vertical, horizontal };
