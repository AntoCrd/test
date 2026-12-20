/**
 * Mise en page propre à chaque format (en pixels).
 * Le vertical garde 250 px libres en haut et en bas (interface Instagram/TikTok)
 * pour tout ce qui est texte ou interface (les photos, elles, vont jusqu'aux bords).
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
  /** App Photos : barres translucides en haut et en bas, pellicule de vignettes. */
  viewer: {
    topBarH: number;
    dateY: number;
    dateSize: number;
    placeSize: number;
    sidePad: number;
    bottomBarY: number;
    stripY: number;
    stripH: number;
    thumbW: number;
    thumbActiveW: number;
    toolbarY: number | null; // null = icônes sur la ligne de la pellicule
    iconSize: number;
  };
  /** Mur de photos : tuiles au format de l'écran, pour un zoom sans saut. */
  wall: { cols: number; gap: number; radius: number; startTile: number; wallpaperTile: number };
  lock: { dateY: number; dateSize: number; clockY: number; clockSize: number; buttonsY: number | null; buttonSize: number; homeY: number | null };
};

const vertical: Layout = {
  W: 1080,
  H: 1920,
  calendar: { padX: 56, navY: 290, weekdayY: 376, listTop: 440, monthTitleSize: 68, cellH: 150, numberSize: 50, monthGap: 80, zoom: 2.3 },
  viewer: { topBarH: 430, dateY: 286, dateSize: 40, placeSize: 30, sidePad: 56, bottomBarY: 1440, stripY: 1468, stripH: 84, thumbW: 54, thumbActiveW: 104, toolbarY: 1588, iconSize: 50 },
  wall: { cols: 4, gap: 10, radius: 18, startTile: 9, wallpaperTile: 6 },
  lock: { dateY: 300, dateSize: 46, clockY: 350, clockSize: 290, buttonsY: 1500, buttonSize: 104, homeY: 1640 },
};

const horizontal: Layout = {
  W: 1920,
  H: 1080,
  calendar: { padX: 420, navY: 46, weekdayY: 122, listTop: 176, monthTitleSize: 54, cellH: 108, numberSize: 40, monthGap: 56, zoom: 2.6 },
  viewer: { topBarH: 124, dateY: 22, dateSize: 34, placeSize: 25, sidePad: 48, bottomBarY: 948, stripY: 972, stripH: 76, thumbW: 48, thumbActiveW: 92, toolbarY: null, iconSize: 44 },
  wall: { cols: 5, gap: 10, radius: 14, startTile: 12, wallpaperTile: 8 },
  lock: { dateY: 96, dateSize: 40, clockY: 138, clockSize: 230, buttonsY: null, buttonSize: 0, homeY: null },
};

export const LAYOUTS: Record<Format, Layout> = { vertical, horizontal };
