import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT_FAMILY, GRADE, MUSIC, TIMELINE } from "./config";
import { Format, LAYOUTS } from "./layout";
import { easeInOut, prog } from "./lib/anim";
import { barHeight, Bars } from "./components/Bars";
import { Calendar } from "./scenes/Calendar";
import { Film } from "./scenes/Film";
import { Midnight } from "./scenes/Midnight";
import { Grain } from "./components/Texture";

export type RecapProps = { format: Format };

export const Recap: React.FC<RecapProps> = ({ format }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const L = LAYOUTS[format];
  const t = frame / fps;
  const T = TIMELINE;

  const bar = barHeight(L, t, fps);
  // boucle : retour en fondu sur la toute première image
  const loopIn = prog(t, T.outro + 0.9, T.end - 0.3, easeInOut);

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
      {t < T.open + 1 && <Calendar L={L} t={t} fps={fps} />}
      {t >= T.open && t < T.midnight && <Film L={L} t={t} fps={fps} />}
      {t >= T.midnight && t < T.outro + 0.75 && <Midnight L={L} t={t} fps={fps} />}

      {/* pendant le film, les bandes sont dessinées par la scène, sous les légendes */}
      {(t < T.open || t >= T.midnight) && <Bars L={L} h={bar} />}
      {t >= T.open && GRADE.grain > 0 && <Grain W={L.W} H={L.H} frame={frame} fps={fps} />}

      {loopIn > 0 && (
        <AbsoluteFill style={{ opacity: loopIn }}>
          <Calendar L={L} t={0} fps={fps} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
