import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT_FAMILY, MUSIC, TIMELINE } from "./config";
import { Format, LAYOUTS } from "./layout";
import { easeInOut, prog } from "./lib/anim";
import { Calendar } from "./scenes/Calendar";
import { Lock, loopProgress } from "./scenes/Lock";
import { Viewer } from "./scenes/Viewer";
import { BestOf, Wall } from "./scenes/Wall";

export type RecapProps = { format: Format };

export const Recap: React.FC<RecapProps> = ({ format }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const L = LAYOUTS[format];
  const t = frame / fps;
  const T = TIMELINE;

  const loopIn = loopProgress(t);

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
      {t < T.photos + 0.85 && <Calendar L={L} t={t} fps={fps} />}
      {t >= T.photos && t < T.bestOf && <Viewer L={L} t={t} fps={fps} />}
      {t >= T.bestOf && t < T.wall && <BestOf L={L} t={t} fps={fps} />}
      {t >= T.wall && t < T.lock + 0.75 && <Wall L={L} t={t} fps={fps} />}
      {t >= T.lock + 0.7 && t < T.end && loopIn < 1 && <Lock L={L} t={t} fps={fps} />}
      {/* boucle : retour en fondu sur la toute première image */}
      {loopIn > 0 && (
        <AbsoluteFill style={{ opacity: loopIn }}>
          <Calendar L={L} t={0} fps={fps} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
