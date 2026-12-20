import React from "react";
import { Img, staticFile } from "remotion";
import { PHOTOS, PhotoDef, PhotoId } from "../config";
import { NOT_FOR_LARGE } from "../photo-report.generated";
import { rng } from "../lib/anim";

const mix = (hex: string, to: string, k: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [a, b] = [p(hex), p(to)];
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",")})`;
};

/**
 * Visuel de remplacement « plan défocalisé » : halos de lumière flous et bokeh
 * sur fond sombre, en attendant les vraies photos.
 */
const Placeholder: React.FC<{ def: PhotoDef["placeholder"] }> = ({ def }) => {
  const r = rng(def.seed);
  const [sky, back, front, sun] = def.colors;
  const base = mix(front, "#000000", 0.72);
  const sunX = 200 + r() * 600;
  const sunY = def.kind === "sea" ? 480 + r() * 80 : 260 + r() * 300;
  const dots = def.kind === "city" ? 22 : def.kind === "sea" ? 10 : 7;
  return (
    <svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" style={{ width: "100%", height: "100%", display: "block" }}>
      <defs>
        <filter id="ph-soft" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="80" />
        </filter>
        <filter id="ph-bokeh" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
        <radialGradient id="ph-vig" cx="50%" cy="50%" r="72%">
          <stop offset="55%" stopColor="#000" stopOpacity="0" />
          <stop offset="100%" stopColor="#000" stopOpacity="0.75" />
        </radialGradient>
      </defs>
      <rect width={1000} height={1000} fill={base} />
      <g filter="url(#ph-soft)">
        <ellipse cx={300 + r() * 400} cy={120} rx={600} ry={260} fill={mix(sky, "#000000", 0.35)} opacity={0.8} />
        <ellipse cx={r() * 1000} cy={880} rx={520} ry={240} fill={mix(back, "#000000", 0.4)} opacity={0.9} />
        {def.kind === "sea" && <rect x={-100} y={sunY + 40} width={1200} height={90} fill={sun} opacity={0.35} />}
        <circle cx={sunX} cy={sunY} r={170 + r() * 60} fill={sun} opacity={0.75} />
        <circle cx={sunX + (r() - 0.5) * 300} cy={sunY + 160} r={130} fill={mix(back, sun, 0.4)} opacity={0.6} />
      </g>
      <g filter="url(#ph-bokeh)">
        {Array.from({ length: dots }, (_, i) => {
          const R = 12 + r() * (def.kind === "city" ? 34 : 46);
          return <circle key={i} cx={r() * 1000} cy={def.kind === "city" ? 300 + r() * 600 : r() * 1000} r={R} fill={i % 3 ? sun : sky} opacity={0.18 + r() * 0.4} />;
        })}
      </g>
      <rect width={1000} height={1000} fill="url(#ph-vig)" />
    </svg>
  );
};

export const PhotoContent: React.FC<{ id: PhotoId; large?: boolean }> = ({ id, large }) => {
  const def: PhotoDef = PHOTOS[id];
  const blocked = large && NOT_FOR_LARGE.includes(id);
  if (def.src && !blocked) {
    const f = def.focal ?? { x: 0.5, y: 0.5 };
    return (
      <Img
        src={staticFile(def.src)}
        style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: `${f.x * 100}% ${f.y * 100}%`, display: "block" }}
      />
    );
  }
  return <Placeholder def={def.placeholder} />;
};

export const Photo: React.FC<{ id: PhotoId; large?: boolean; radius?: number; style?: React.CSSProperties }> = ({
  id,
  large,
  radius = 0,
  style,
}) => (
  <div style={{ overflow: "hidden", borderRadius: radius, background: "#1C1C1E", ...style }}>
    <PhotoContent id={id} large={large} />
  </div>
);

/**
 * Pile de photos qui se succèdent à des instants donnés (fondu court + léger zoom).
 */
export const PhotoSequence: React.FC<{
  ids: PhotoId[];
  cuts: number[]; // instants (s) où ids[i] apparaît
  t: number;
  fps: number;
  large?: boolean;
}> = ({ ids, cuts, t, large }) => {
  let k = 0;
  for (let i = 0; i < cuts.length; i++) if (cuts[i] <= t) k = i;
  const since = t - cuts[k];
  const p = Math.min(1, Math.max(0, since / 0.14));
  const eased = 1 - Math.pow(1 - p, 3);
  const zoom = 1 + 0.06 * Math.pow(1 - Math.min(1, since / 0.5), 3);
  const layer = (id: PhotoId, extra: React.CSSProperties) => (
    <div style={{ position: "absolute", inset: 0, ...extra }}>
      <PhotoContent id={id} large={large} />
    </div>
  );
  return (
    <>
      {k > 0 && p < 1 && layer(ids[k - 1], {})}
      {layer(ids[k], { opacity: k === 0 && cuts[0] >= t ? 1 : eased, transform: `scale(${zoom})` })}
    </>
  );
};
