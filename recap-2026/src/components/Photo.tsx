import React from "react";
import { Img, OffthreadVideo, Sequence, staticFile, useVideoConfig } from "remotion";
import { FILM, PHOTOS, PhotoDef, PhotoId } from "../config";

const defOf = (id: PhotoId): PhotoDef => PHOTOS[id];

export const isVideo = (id: PhotoId) => !!defOf(id).src?.endsWith(".mp4");

/** URL de la photo (ou de la vidéo), ou du visuel de remplacement si elle manque. */
export const photoUrl = (id: PhotoId) => {
  const def = defOf(id);
  if (!def.src) return staticFile(`placeholders/${id}.jpg`);
  return staticFile(FILM.grade ? def.src : `media-src/${def.src}`);
};

export const focalOf = (id: PhotoId) => {
  const def = defOf(id);
  const f = def.src ? (def.focal ?? { x: 0.5, y: 0.5 }) : { x: 0.5, y: 0.5 };
  return `${f.x * 100}% ${f.y * 100}%`;
};

/**
 * Une photo ou une vidéo en plein cadre (recadrée sur son point focal).
 * `from` : instant (en s) où le plan commence, pour qu'une vidéo démarre au début de son extrait.
 * Toutes les images remplissent le cadre (recadrées) ; npm run check-photos signale celles qui sont petites ou floues.
 */
export const PhotoContent: React.FC<{ id: PhotoId; large?: boolean; from?: number; style?: React.CSSProperties }> = ({ id, from = 0, style }) => {
  const { fps } = useVideoConfig();
  const cover: React.CSSProperties = { width: "100%", height: "100%", objectFit: "cover", objectPosition: focalOf(id), display: "block", ...style };
  if (isVideo(id)) {
    return (
      <Sequence from={Math.round(from * fps)} layout="none">
        <OffthreadVideo src={photoUrl(id)} muted playbackRate={FILM.videoSpeed} style={cover} />
      </Sequence>
    );
  }
  return <Img src={photoUrl(id)} style={cover} />;
};
