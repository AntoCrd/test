import React from "react";
import { Audio, interpolate, Sequence, staticFile, useVideoConfig } from "remotion";
import { AMBIENCE, ENDING, MUSIC, SFX, TIMELINE } from "../config";
import { DAY_TICKS, JUMPS, SHOTS } from "../lib/story";

type Hit = { file: string; at: number; volume: number };

const hits = (): Hit[] => {
  const T = TIMELINE;
  const list: Hit[] = [
    { file: "calendar-scroll", at: 0, volume: 0.3 },
    { file: "pop", at: 2.5, volume: 0.6 },
    { file: "iris", at: T.open - 0.12, volume: 0.7 },
    { file: "close-swell", at: T.close, volume: 0.6 },
    { file: "pop", at: T.close + 0.56, volume: 0.6 },
    { file: "whoosh-soft", at: T.close + 0.75, volume: 0.5 },
    { file: "pop", at: T.newYear + 0.2, volume: 0.6 },
    { file: "whoosh-zoom", at: T.wake - 0.42, volume: 0.6 },
    { file: "lock", at: T.off - 0.01, volume: 1 },
  ];
  if (ENDING === "lock") list.push({ file: "iris", at: T.wake - 0.12, volume: 0.6 }, { file: "ding", at: T.notif, volume: 0.6 });
  // un petit tic à chaque jour (molette iOS)
  else DAY_TICKS.forEach((b) => list.push({ file: "tick", at: T.wake + b * T.beat, volume: b < 4 ? 0.9 : 0.55 }));
  JUMPS.forEach((j) => {
    list.push({ file: "whoosh-soft", at: j.start, volume: 0.45 });
    list.push({ file: "scroll-short", at: j.start + 0.32, volume: 0.6 });
    list.push({ file: "whoosh-zoom", at: j.end - 0.42, volume: 0.6 });
  });
  return list;
};

/** Musique, vrais sons des vidéos et bruitages. */
export const Sound: React.FC<{ music: boolean | string }> = ({ music }) => {
  const { fps } = useVideoConfig();
  const src = typeof music === "string" ? music : music ? MUSIC.src : null;
  return (
    <>
      {src && (
        <Audio
          src={staticFile(src)}
          volume={(f) => MUSIC.volume * interpolate(f, [TIMELINE.off * fps, (TIMELINE.off + MUSIC.fadeOut) * fps], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
        />
      )}
      {SFX.volume > 0 &&
        hits().map((h, i) => (
          <Sequence key={i} from={Math.max(0, Math.round(h.at * fps))} layout="none">
            <Audio src={staticFile(`sfx/${h.file}.wav`)} volume={SFX.volume * h.volume} />
          </Sequence>
        ))}
      {AMBIENCE.filter((a) => a.volume > 0).map((a) => {
        const s = SHOTS.find((x) => x.step.id === a.shot);
        if (!s) return null;
        return (
          <Sequence key={a.shot} from={Math.round((s.start - (a.lead ?? 0)) * fps)} layout="none">
            <Audio src={staticFile(a.file)} volume={a.volume} />
          </Sequence>
        );
      })}
    </>
  );
};
