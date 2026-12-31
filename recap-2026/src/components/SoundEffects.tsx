import React from "react";
import { Audio, Sequence, staticFile } from "remotion";
import { SFX, TIMELINE, Transition } from "../config";
import { SEQ_CUTS, SEQ_TRANSITIONS } from "../lib/timeline";

type Hit = { file: string; at: number; volume?: number };

// bruitage de chaque transition, et décalage pour que le « pic » tombe sur la coupe
const BY_TRANSITION: Record<Transition, { file: string; lead: number; volume: number }> = {
  zoom: { file: "whoosh-zoom", lead: 0.3, volume: 0.8 },
  flash: { file: "whoosh-soft", lead: 0.15, volume: 0.7 },
  push: { file: "whoosh-slide", lead: 0.15, volume: 0.7 },
  mask: { file: "whoosh-soft", lead: 0.12, volume: 0.8 },
  slide: { file: "whoosh-slide", lead: 0.15, volume: 0.8 },
  blur: { file: "air", lead: 0.2, volume: 0.7 },
  whip: { file: "whip", lead: 0.08, volume: 0.75 },
  whipV: { file: "whip", lead: 0.08, volume: 0.75 },
  strips: { file: "strips", lead: 0.02, volume: 0.7 },
  cut: { file: "shutter", lead: 0, volume: 0.45 },
};

const hits = (): Hit[] => {
  const T = TIMELINE;
  const list: Hit[] = [
    { file: "calendar-scroll", at: 0, volume: 0.3 },
    { file: "pop", at: 2.5, volume: 0.6 },
    { file: "iris", at: T.open - 0.12 },
    { file: "riser-wall", at: T.wall - 0.5, volume: 0.7 },
    { file: "downlifter", at: T.final - 0.3, volume: 0.6 },
    { file: "close-swell", at: T.close, volume: 0.8 },
    { file: "ding", at: T.close + 0.58, volume: 0.7 },
    { file: "scroll-short", at: T.newYear, volume: 0.6 },
    { file: "pop", at: T.newYear + 0.9, volume: 0.7 },
    { file: "whoosh-soft", at: T.yearView - 0.15, volume: 0.6 },
  ];
  SEQ_CUTS.forEach((c, k) => {
    // entre les photos : seulement si SFX.transitions est activé (sinon c'est la musique qui porte)
    if (k === 0 || !SFX.transitions) return;
    const s = BY_TRANSITION[SEQ_TRANSITIONS[k]];
    list.push({ file: s.file, at: c - s.lead, volume: s.volume });
  });
  return list;
};

/** Tous les bruitages, calés sur le montage (suivent automatiquement les coupes). */
export const SoundEffects: React.FC<{ fps: number }> = ({ fps }) => {
  if (SFX.volume <= 0) return null;
  return (
    <>
      {hits().map((h, i) => (
        <Sequence key={i} from={Math.max(0, Math.round(h.at * fps))} layout="none">
          <Audio src={staticFile(`sfx/${h.file}.wav`)} volume={SFX.volume * (h.volume ?? 1)} />
        </Sequence>
      ))}
    </>
  );
};
