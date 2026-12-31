import type { PhotoDef } from "../config";
import { rng } from "./anim";

const mix = (hex: string, to: string, k: number) => {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const [a, b] = [p(hex), p(to)];
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(",")})`;
};

/** SVG du visuel de remplacement (lumières floues + bokeh), en attendant les vraies photos. */
export const placeholderSvg = (def: NonNullable<PhotoDef["placeholder"]>, size = 1200) => {
  const r = rng(def.seed);
  const [sky, back, front, sun] = def.colors;
  const sunX = 200 + r() * 600;
  const sunY = def.kind === "sea" ? 480 + r() * 80 : 260 + r() * 300;
  const dots = def.kind === "city" ? 22 : def.kind === "sea" ? 12 : 9;
  const bokeh = Array.from({ length: dots }, (_, i) => {
    const R = 12 + r() * (def.kind === "city" ? 34 : 46);
    const cx = r() * 1000;
    const cy = def.kind === "city" ? 300 + r() * 600 : r() * 1000;
    return `<circle cx="${cx}" cy="${cy}" r="${R}" fill="${i % 3 ? sun : sky}" opacity="${0.25 + r() * 0.45}"/>`;
  }).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 1000 1000">
<defs>
<filter id="s" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="80"/></filter>
<filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
<radialGradient id="v" cx="50%" cy="50%" r="72%"><stop offset="60%" stop-color="#000" stop-opacity="0"/><stop offset="100%" stop-color="#000" stop-opacity="0.5"/></radialGradient>
</defs>
<rect width="1000" height="1000" fill="${mix(front, "#000000", 0.42)}"/>
<g filter="url(#s)">
<ellipse cx="${300 + r() * 400}" cy="120" rx="600" ry="260" fill="${mix(sky, "#000000", 0.15)}" opacity="0.85"/>
<ellipse cx="${r() * 1000}" cy="880" rx="520" ry="240" fill="${mix(back, "#000000", 0.25)}" opacity="0.9"/>
<circle cx="${sunX}" cy="${sunY}" r="${170 + r() * 60}" fill="${sun}" opacity="0.85"/>
<circle cx="${sunX + (r() - 0.5) * 300}" cy="${sunY + 160}" r="130" fill="${mix(back, sun, 0.4)}" opacity="0.7"/>
</g>
<g filter="url(#b)">${bokeh}</g>
<rect width="1000" height="1000" fill="url(#v)"/>
</svg>`;
};
