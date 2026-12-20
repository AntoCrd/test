import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT_FAMILY, MUSIC, TIMELINE } from "./config";
import { Format, LAYOUTS } from "./layout";
import { easeInOut, prog } from "./lib/anim";
import { Calendar } from "./scenes/Calendar";
import { Bento } from "./scenes/Bento";
import { Carousel } from "./scenes/Carousel";
import { Mosaic } from "./scenes/Mosaic";
import { Ending } from "./scenes/Ending";

export type RecapProps = { format: Format };

export const Recap: React.FC<RecapProps> = ({ format }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const L = LAYOUTS[format];
  const t = frame / fps;
  const T = TIMELINE;

  const bentoOut = prog(t, T.mosaic, T.mosaic + 0.6, easeInOut);
  const loopIn = prog(t, T.outro + 0.9, T.end - 0.6, easeInOut);

  return (
    <AbsoluteFill style={{ background: COLORS.background, fontFamily: FONT_FAMILY, WebkitFontSmoothing: "antialiased" }}>
      {MUSIC.src && (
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
      {t < T.pop + 0.7 && <Calendar L={L} t={t} fps={fps} />}
      {t >= T.pop && t < T.mosaic + 0.7 && (
        <AbsoluteFill style={{ opacity: 1 - bentoOut, transform: `scale(${1 - 0.06 * bentoOut})`, filter: bentoOut > 0 ? `blur(${bentoOut * 12}px)` : undefined }}>
          <Carousel L={L} t={t} fps={fps} />
          {t >= T.bento && <Bento L={L} t={t} fps={fps} />}
        </AbsoluteFill>
      )}
      {t >= T.mosaic + 0.25 && t < T.outro + 0.85 && <Mosaic L={L} t={t} fps={fps} />}
      {t >= T.ending && t < T.outro + 0.6 && <Ending L={L} t={t} fps={fps} />}
      {/* boucle : retour en fondu sur la toute première image */}
      {loopIn > 0 && (
        <AbsoluteFill style={{ opacity: loopIn }}>
          <Calendar L={L} t={0} fps={fps} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
