import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT_FAMILY, MUSIC, TIMELINE } from "./config";
import { Format, LAYOUTS } from "./layout";
import { easeInOut, prog } from "./lib/anim";
import { Calendar } from "./scenes/Calendar";
import { Cards } from "./scenes/Cards";
import { Finale } from "./scenes/Finale";
import { Grid } from "./scenes/Grid";
import { Intro } from "./scenes/Intro";
import { Montage } from "./scenes/Montage";

export type RecapProps = { format: Format };

export const Recap: React.FC<RecapProps> = ({ format }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const L = LAYOUTS[format];
  const t = frame / fps;
  const T = TIMELINE;
  // boucle : retour en fondu sur la toute première image
  const loopIn = prog(t, T.outro + 0.55, T.end - 0.25, easeInOut);

  return (
    <AbsoluteFill style={{ background: COLORS.background, fontFamily: FONT_FAMILY, WebkitFontSmoothing: "antialiased", overflow: "hidden" }}>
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
      {t < T.open + 1 && <Calendar L={L} t={t} fps={fps} />}
      {t >= T.open && t < T.cards && <Intro L={L} t={t} fps={fps} />}
      {t >= T.cards && t < T.montage && <Cards L={L} t={t} fps={fps} />}
      {t >= T.montage && t < T.grid + 0.25 && <Montage L={L} t={t} fps={fps} />}
      {t >= T.grid && t < T.finale + 0.45 && <Grid L={L} t={t} fps={fps} />}
      {t >= T.finale && <Finale L={L} t={t} fps={fps} />}
      {loopIn > 0 && (
        <AbsoluteFill style={{ opacity: loopIn }}>
          <Calendar L={L} t={0} fps={fps} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
