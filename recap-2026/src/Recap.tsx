import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT_FAMILY, MUSIC, TIMELINE } from "./config";
import { Format, LAYOUTS } from "./layout";
import { easeInOut, prog } from "./lib/anim";
import { Calendar } from "./scenes/Calendar";
import { EndCalendar } from "./scenes/EndCalendar";
import { Final } from "./scenes/Final";
import { Drop } from "./scenes/Drop";
import { Reel } from "./scenes/Reel";
import { SoundEffects } from "./components/SoundEffects";
import { FilmLook } from "./components/FilmLook";

export type RecapProps = { format: Format; music?: boolean };

export const Recap: React.FC<RecapProps> = ({ format, music = true }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const L = LAYOUTS[format];
  const t = frame / fps;
  const T = TIMELINE;
  // boucle : janvier 2027 s'efface au noir, puis la toute première image (janvier 2026) revient
  const endOut = prog(t, T.end - 0.85, T.end - 0.42, easeInOut);
  const loopIn = prog(t, T.end - 0.4, T.end - 0.02, easeInOut);

  return (
    <AbsoluteFill style={{ background: COLORS.background, fontFamily: FONT_FAMILY, WebkitFontSmoothing: "antialiased", overflow: "hidden" }}>
      {music && MUSIC.src && (
        <Audio
          src={staticFile(MUSIC.src)}
          startFrom={Math.round(MUSIC.startFrom * fps)}
          volume={(f) =>
            MUSIC.volume *
            interpolate(f, [0, MUSIC.fadeIn * fps, durationInFrames - MUSIC.fadeOut * fps, durationInFrames], [0, 1, 1, 0], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })
          }
        />
      )}
      <SoundEffects fps={fps} />
      {t < T.open + 1 && <Calendar L={L} t={t} fps={fps} />}
      {t >= T.open && t < T.wall + 0.3 && <Reel L={L} t={t} fps={fps} />}
      {t >= T.wall && t < T.final + 0.45 && <Drop L={L} t={t} fps={fps} />}
      {t >= T.close && endOut < 1 && (
        <AbsoluteFill style={{ opacity: 1 - endOut }}>
          <EndCalendar L={L} t={t} fps={fps} />
        </AbsoluteFill>
      )}
      {t >= T.final - 0.35 && t < T.close + 0.62 && <Final L={L} t={t} />}
      <FilmLook L={L} t={t} frame={frame} />
      {loopIn > 0 && (
        <AbsoluteFill style={{ opacity: loopIn }}>
          <Calendar L={L} t={0} fps={fps} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
