import React from "react";
import { AbsoluteFill, Audio, interpolate, interpolateColors, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT_FAMILY, MUSIC, TIMELINE } from "./config";
import { Format, LAYOUTS } from "./layout";
import { easeInOut, prog } from "./lib/anim";
import { Calendar } from "./scenes/Calendar";
import { Library } from "./scenes/Library";
import { Mosaic } from "./scenes/Mosaic";
import { PostWorld } from "./scenes/PostWorld";
import { Title } from "./scenes/Title";

export type RecapProps = { format: Format };

export const Recap: React.FC<RecapProps> = ({ format }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const L = LAYOUTS[format];
  const t = frame / fps;
  const T = TIMELINE;

  const bg = interpolateColors(t, [T.contract + 0.4, T.contract + 1.2], [COLORS.background, COLORS.black]);
  // Boucle : l'écran orange se referme en cercle et révèle la toute première image.
  const irisStart = T.outro + 1.6;
  const iris = prog(t, irisStart, T.end - 0.45, easeInOut);
  const R = (Math.hypot(L.W, L.H) / 2) * (1 - iris);

  return (
    <AbsoluteFill style={{ background: bg, fontFamily: FONT_FAMILY, WebkitFontSmoothing: "antialiased" }}>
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
      {t >= T.band && t < irisStart + 0.05 && <PostWorld L={L} t={t} fps={fps} />}
      {t < T.pop + 0.7 && <Calendar L={L} t={t} />}
      {t >= T.pop && t < T.mosaic + 0.6 && <Library L={L} t={t} fps={fps} />}
      {t >= T.mosaic + 0.4 && t < T.contract + 1.35 && <Mosaic L={L} t={t} fps={fps} />}
      {t >= T.contract + 1.25 && t < T.band + 0.5 && <Title L={L} t={t} fps={fps} />}
      {t >= irisStart && (
        <>
          <Calendar L={L} t={0} />
          {R > 0.5 && (
            <AbsoluteFill>
              <div
                style={{
                  position: "absolute",
                  left: L.W / 2 - R,
                  top: L.H / 2 - R,
                  width: R * 2,
                  height: R * 2,
                  borderRadius: "50%",
                  background: COLORS.orange,
                }}
              />
            </AbsoluteFill>
          )}
        </>
      )}
    </AbsoluteFill>
  );
};
