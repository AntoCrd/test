import React from "react";
import { Img, staticFile } from "remotion";
import { PHOTOS, PhotoDef, PhotoId } from "../config";
import { NOT_FOR_LARGE } from "../photo-report.generated";

/** URL de la photo, ou du visuel de remplacement si elle manque (ou est trop petite pour le grand format). */
export const photoUrl = (id: PhotoId, large = false) => {
  const def: PhotoDef = PHOTOS[id];
  const blocked = large && NOT_FOR_LARGE.includes(id);
  return def.src && !blocked ? staticFile(def.src) : staticFile(`placeholders/${id}.jpg`);
};

export const focalOf = (id: PhotoId) => {
  const def: PhotoDef = PHOTOS[id];
  const f = def.src ? (def.focal ?? { x: 0.5, y: 0.5 }) : { x: 0.5, y: 0.5 };
  return `${f.x * 100}% ${f.y * 100}%`;
};

export const PhotoContent: React.FC<{ id: PhotoId; large?: boolean; style?: React.CSSProperties }> = ({ id, large, style }) => (
  <Img
    src={photoUrl(id, large)}
    style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: focalOf(id), display: "block", ...style }}
  />
);
