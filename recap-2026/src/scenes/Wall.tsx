import React from "react";
import { AbsoluteFill } from "remotion";
import { LOCKSCREEN, PhotoId, SCENE_PHOTOS, TIMELINE } from "../config";
import type { Layout } from "../layout";
import { PhotoContent } from "../components/Photo";
import { easeInOut, lerp, lerpScale, prog, spr } from "../lib/anim";
import { BESTOF_CUTS, indexAt } from "../lib/timeline";

/** Best-of : coupes franches plein écran, chaque photo arrive avec un léger recul. */
export const BestOf: React.FC<{ L: Layout; t: number; fps: number }> = ({ t, fps }) => {
  const ids = SCENE_PHOTOS.bestOf;
  const k = Math.max(0, indexAt(BESTOF_CUTS, t));
  const s = spr(t, BESTOF_CUTS[k], fps, { damping: 26, stiffness: 220 });
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `scale(${1.06 - 0.06 * s})` }}>
        <PhotoContent id={ids[k]} large />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** Géométrie du mur : tuiles au format de l'écran, grille centrée. */
export const wallGeometry = (L: Layout) => {
  const { cols, gap } = L.wall;
  const tw = (L.W - (cols + 1) * gap) / cols;
  const th = (tw * L.H) / L.W;
  const rows = Math.ceil((L.H + gap) / (th + gap)) + 1;
  const gridH = rows * th + (rows + 1) * gap;
  const y0 = (L.H - gridH) / 2;
  const tiles = Array.from({ length: cols * rows }, (_, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    return { x: gap + c * (tw + gap), y: y0 + gap + r * (th + gap), w: tw, h: th };
  });
  return { tw, th, tiles, sFull: L.W / tw };
};

/**
 * Mur de photos : on part de la dernière photo du best-of (plein écran = une tuile),
 * on dézoome sur tout le mur, puis on zoome sur la photo du fond d'écran.
 */
export const Wall: React.FC<{ L: Layout; t: number; fps: number }> = ({ L, t, fps }) => {
  const g = wallGeometry(L);
  const ids: PhotoId[] = g.tiles.map((_, i) => SCENE_PHOTOS.wall[i % SCENE_PHOTOS.wall.length]);
  ids[L.wall.startTile] = SCENE_PHOTOS.bestOf[SCENE_PHOTOS.bestOf.length - 1];
  ids[L.wall.wallpaperTile] = LOCKSCREEN.wallpaper;
  const start = g.tiles[L.wall.startTile];
  const end = g.tiles[L.wall.wallpaperTile];
  const sc = { x: L.W / 2, y: L.H / 2 };

  const out = spr(t, TIMELINE.wall, fps, { damping: 30, stiffness: 48 });
  const zin = prog(t, TIMELINE.lock - 0.35, TIMELINE.lock + 0.7, easeInOut);
  let s: number;
  let px: number;
  let py: number;
  if (zin <= 0) {
    s = lerpScale(g.sFull, 1, out);
    const w = (1 / s - 1 / g.sFull) / (1 - 1 / g.sFull);
    px = lerp(start.x + start.w / 2, sc.x, w);
    py = lerp(start.y + start.h / 2, sc.y, w);
  } else {
    s = lerpScale(1, g.sFull, zin);
    const w = (1 - 1 / s) / (1 - 1 / g.sFull);
    px = lerp(sc.x, end.x + end.w / 2, w);
    py = lerp(sc.y, end.y + end.h / 2, w);
  }
  // les coins s'arrondissent à mesure qu'on s'éloigne du plein écran
  const round = L.wall.radius * Math.min(1, (g.sFull - s) / (g.sFull - 1));

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          inset: 0,
          transformOrigin: "0 0",
          transform: `translate(${sc.x}px, ${sc.y}px) scale(${s}) translate(${-px}px, ${-py}px)`,
        }}
      >
        {g.tiles.map((r, i) => (
          <div key={i} style={{ position: "absolute", left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: round, overflow: "hidden" }}>
            <PhotoContent id={ids[i]} large={i === L.wall.startTile || i === L.wall.wallpaperTile} />
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
