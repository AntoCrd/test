import React from "react";
import type { PhotoId } from "../config";
import type { Layout } from "../layout";
import { photoUrl } from "./Photo";

/** Un caractère placé dans une case ; y = décalage vertical en em (roulement). */
export type Glyph = { ch: string; slot: number; y: number };

/**
 * Gros chiffres remplis d'une photo (la photo reste fixe à l'écran, les lettres la découpent).
 * `zoom` agrandit les lettres autour d'un point pour « plonger » dans la photo.
 * `windowed` cache ce qui sort de la ligne (pour faire rouler les chiffres).
 */
export const TypeLine: React.FC<{
  L: Layout;
  uid: string;
  glyphs: Glyph[];
  slots: number;
  photo: PhotoId;
  zoom?: number;
  origin?: { x: number; y: number };
  windowed?: boolean;
}> = ({ L, uid, glyphs, slots, photo, zoom = 1, origin, windowed = true }) => {
  const { W, H } = L;
  const { cy, size, adv } = L.type;
  const o = origin ?? { x: W / 2, y: cy };
  const cam = `translate(${o.x} ${o.y}) scale(${zoom}) translate(${-o.x} ${-o.y})`;
  const slotX = (s: number) => W / 2 + (s - (slots - 1) / 2) * adv * size;
  const base = cy + 0.362 * size;
  const textId = `tl-text-${uid}`;
  const winId = `tl-win-${uid}`;
  return (
    <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
      <defs>
        <clipPath id={textId}>
          {glyphs.map((g, i) => (
            <text
              key={i}
              x={slotX(g.slot)}
              y={base}
              transform={`${cam} translate(0 ${g.y * size})`}
              textAnchor="middle"
              fontFamily="Inter"
              fontWeight={800}
              fontSize={size}
            >
              {g.ch}
            </text>
          ))}
        </clipPath>
        <clipPath id={winId}>
          <rect x={-W} y={cy - 0.43 * size} width={3 * W} height={0.86 * size} transform={cam} />
        </clipPath>
      </defs>
      <g clipPath={windowed ? `url(#${winId})` : undefined}>
        <g clipPath={`url(#${textId})`}>
          <rect width={W} height={H} fill="#fff" />
          <image href={photoUrl(photo, true)} x={0} y={0} width={W} height={H} preserveAspectRatio="xMidYMid slice" />
        </g>
      </g>
    </svg>
  );
};

/** Position d'une case de chiffre à l'écran. */
export const slotCenter = (L: Layout, slots: number, s: number) => ({
  x: L.W / 2 + (s - (slots - 1) / 2) * L.type.adv * L.type.size,
  y: L.type.cy,
});
