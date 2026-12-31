import React from "react";
import { Img, OffthreadVideo, Sequence, staticFile, useVideoConfig } from "remotion";
import { PHOTOS, PhotoDef, PhotoId } from "../config";
import { NOT_FOR_LARGE } from "../photo-report.generated";

const defOf = (id: PhotoId): PhotoDef => PHOTOS[id];

export const isVideo = (id: PhotoId) => !!defOf(id).src?.endsWith(".mp4");

/** URL de la photo (ou de la vidéo), ou du visuel de remplacement si elle manque. */
export const photoUrl = (id: PhotoId) => {
  const def = defOf(id);
  return def.src ? staticFile(def.src) : staticFile(`placeholders/${id}.jpg`);
};

export const focalOf = (id: PhotoId) => {
  const def = defOf(id);
  const f = def.src ? (def.focal ?? { x: 0.5, y: 0.5 }) : { x: 0.5, y: 0.5 };
  return `${f.x * 100}% ${f.y * 100}%`;
};

/**
 * Une photo ou une vidéo en plein cadre (recadrée sur son point focal).
 * `from` : instant (en s) où le plan commence, pour qu'une vidéo démarre au début de son extrait.
 * Une photo trop petite ou floue (npm run check-photos) n'est pas agrandie : elle est posée
 * en plus petit sur une version floue d'elle-même.
 */
export const PhotoContent: React.FC<{ id: PhotoId; large?: boolean; from?: number; style?: React.CSSProperties }> = ({ id, large, from = 0, style }) => {
  const { fps } = useVideoConfig();
  const cover: React.CSSProperties = { width: "100%", height: "100%", objectFit: "cover", objectPosition: focalOf(id), display: "block", ...style };
  if (isVideo(id)) {
    return (
      <Sequence from={Math.round(from * fps)} layout="none">
        <OffthreadVideo src={photoUrl(id)} muted style={cover} />
      </Sequence>
    );
  }
  if (large && NOT_FOR_LARGE.includes(id)) {
    return (
      <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden", background: "#000", ...style }}>
        <Img src={photoUrl(id)} style={{ position: "absolute", inset: -60, width: "calc(100% + 120px)", height: "calc(100% + 120px)", objectFit: "cover", filter: "blur(40px) brightness(0.55)" }} />
        <Img
          src={photoUrl(id)}
          style={{ position: "absolute", inset: "10%", width: "80%", height: "80%", objectFit: "contain" }}
        />
      </div>
    );
  }
  return <Img src={photoUrl(id)} style={cover} />;
};
