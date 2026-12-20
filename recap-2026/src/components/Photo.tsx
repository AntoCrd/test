import React from "react";
import { Img, staticFile } from "remotion";
import { PHOTOS, PhotoDef, PhotoId } from "../config";
import { NOT_FOR_LARGE } from "../photo-report.generated";
import { rng } from "../lib/anim";

/** Visuel de remplacement : paysage plat aux tons doux, tant qu'aucune photo n'est fournie. */
const Placeholder: React.FC<{ def: PhotoDef["placeholder"] }> = ({ def }) => {
  const r = rng(def.seed);
  const [sky, back, front, sun] = def.colors;
  const sunX = 220 + r() * 560;
  const sunY = 210 + r() * 160;
  const sunR = 70 + r() * 40;
  const shapes: React.ReactNode[] = [];

  if (def.kind === "hills") {
    const a = 560 + r() * 80;
    const b = 480 + r() * 120;
    const c = 600 + r() * 80;
    shapes.push(
      <path key="b" d={`M0,${a} C300,${b - 60} 620,${b + 40} 1000,${c - 80} L1000,1000 L0,1000Z`} fill={back} />,
      <path key="f" d={`M0,${c + 120} C260,${c + 20} 560,${a + 200} 1000,${b + 180} L1000,1000 L0,1000Z`} fill={front} />,
    );
  } else if (def.kind === "mountain") {
    const p1 = 250 + r() * 200;
    const p2 = 600 + r() * 200;
    const h1 = 330 + r() * 80;
    const h2 = 400 + r() * 80;
    shapes.push(
      <path key="m1" d={`M${p1 - 420},820 L${p1},${h1} L${p1 + 420},820Z`} fill={back} />,
      <path key="s1" d={`M${p1 - 72},${h1 + 70} L${p1},${h1} L${p1 + 72},${h1 + 70} L${p1 + 30},${h1 + 58} L${p1},${h1 + 80} L${p1 - 34},${h1 + 56}Z`} fill={sun} opacity={0.9} />,
      <path key="m2" d={`M${p2 - 380},860 L${p2},${h2} L${p2 + 380},860Z`} fill={front} />,
      <rect key="g" x={0} y={800} width={1000} height={200} fill={front} />,
    );
  } else if (def.kind === "sea") {
    shapes.push(
      <rect key="sea" x={0} y={610} width={1000} height={390} fill={back} />,
      <path key="isl" d={`M${100 + r() * 300},612 q90,-46 200,0Z`} fill={front} />,
      ...[0, 1, 2, 3].map((i) => (
        <rect key={`r${i}`} x={sunX - (90 - i * 18)} y={650 + i * 60} width={(90 - i * 18) * 2} height={12} rx={6} fill={sun} opacity={0.65} />
      )),
      <rect key="shore" x={0} y={900} width={1000} height={100} fill={front} opacity={0.55} />,
    );
  } else {
    let x = -20;
    while (x < 1000) {
      const w = 70 + r() * 80;
      const h = 260 + r() * 260;
      shapes.push(<rect key={`b${x}`} x={x} y={860 - h} width={w - 8} height={h + 140} fill={back} />);
      x += w;
    }
    x = -40;
    while (x < 1000) {
      const w = 90 + r() * 110;
      const h = 120 + r() * 200;
      shapes.push(<rect key={`f${x}`} x={x} y={900 - h} width={w - 6} height={h + 100} fill={front} />);
      x += w;
    }
  }

  return (
    <svg viewBox="0 0 1000 1000" preserveAspectRatio="xMidYMid slice" style={{ width: "100%", height: "100%", display: "block" }}>
      <rect width={1000} height={1000} fill={sky} />
      <circle cx={sunX} cy={sunY} r={sunR} fill={sun} />
      {shapes}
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
