import React from "react";
import { Easing, Img, staticFile } from "remotion";
import { Shot } from "../config";
import { lerp, lerpScale, prog } from "../lib/anim";
import { MEDIA } from "../media.generated";
import { Media } from "./Media";

const travel = Easing.bezier(0.55, 0, 0.25, 1);

/**
 * Salle de cinéma : le plan suivant est projeté sur l'écran de la photo,
 * puis la caméra avance jusqu'à ce que l'écran remplisse tout le cadre.
 */
export const ScreenShot: React.FC<{ shot: Shot; next: { shot: Shot; from: number; to: number }; W: number; H: number; t: number; start: number; end: number }> = ({
  shot,
  next,
  W,
  H,
  t,
  start,
  end,
}) => {
  const m = MEDIA[shot.id];
  const q = shot.screen!.corners;
  const c = (W > H ? (shot.ch ?? shot.c) : shot.c) ?? [0.5, 0.5];
  const base = Math.max(W / m.w, H / m.h) * 1.02;
  const e = travel(prog(t, start + shot.screen!.starts * 0.6, end, (n) => n));
  // intérieur de l'écran (fractions de la photo)
  const L = Math.max(q[0][0], q[3][0]);
  const R = Math.min(q[1][0], q[2][0]);
  const T = Math.max(q[0][1], q[1][1]);
  const B = Math.min(q[2][1], q[3][1]);
  const full = Math.max(W / ((R - L) * m.w), H / ((B - T) * m.h)) * 1.01;
  const s = lerpScale(base, full, e);
  const mid = [(L + R) / 2, (T + B) / 2];
  const x0 = Math.min(0, Math.max(W - m.w * base, W / 2 - c[0] * m.w * base));
  const y0 = Math.min(0, Math.max(H - m.h * base, H / 2 - c[1] * m.h * base));
  const cx = lerp(x0 + mid[0] * m.w * base, W / 2, e);
  const cy = lerp(y0 + mid[1] * m.h * base, H / 2, e);
  const x = cx - mid[0] * m.w * s;
  const y = cy - mid[1] * m.h * s;
  const pts = q.map(([a, b]) => [x + a * m.w * s, y + b * m.h * s]);
  const box = {
    l: Math.max(0, Math.min(...pts.map((k) => k[0]))),
    t: Math.max(0, Math.min(...pts.map((k) => k[1]))),
    r: Math.min(W, Math.max(...pts.map((k) => k[0]))),
    b: Math.min(H, Math.max(...pts.map((k) => k[1]))),
  };
  const on = t >= next.from;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: "#000" }}>
      <Img src={staticFile(m.src)} style={{ position: "absolute", left: 0, top: 0, width: m.w * s, height: m.h * s, maxWidth: "none", transform: `translate(${x}px, ${y}px)` }} />
      {on && (
        <div style={{ position: "absolute", inset: 0, clipPath: `polygon(${pts.map((k) => `${k[0]}px ${k[1]}px`).join(",")})` }}>
          <div style={{ position: "absolute", left: box.l, top: box.t, width: box.r - box.l, height: box.b - box.t, overflow: "hidden" }}>
            <Media shot={next.shot} W={box.r - box.l} H={box.b - box.t} t={t} from={next.from} to={next.to} />
          </div>
        </div>
      )}
    </div>
  );
};
