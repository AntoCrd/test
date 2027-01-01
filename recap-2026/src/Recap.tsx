import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, ENDING, FONT_FAMILY, TIMELINE } from "./config";
import { Format, LAYOUTS } from "./layout";
import { Sound } from "./components/Sound";
import { Ending } from "./scenes/Ending";
import { LockScreen } from "./scenes/LockScreen";
import { Opening } from "./scenes/Opening";
import { StoryInRing } from "./scenes/Story";

export type RecapProps = { format: Format; music?: boolean | string };

export const Recap: React.FC<RecapProps> = ({ format, music = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = LAYOUTS[format];
  const t = frame / fps;
  const T = TIMELINE;

  return (
    <AbsoluteFill style={{ background: COLORS.background, fontFamily: FONT_FAMILY, WebkitFontSmoothing: "antialiased", overflow: "hidden" }}>
      <Sound music={music} />
      {t < T.open + 0.6 && <Opening L={L} t={t} fps={fps} />}
      {t >= T.close && (ENDING === "days" ? t < T.off : t < T.wake + 0.6) && <Ending L={L} t={t} fps={fps} />}
      {t >= T.open && t < T.close + 0.6 && <StoryInRing L={L} t={t} fps={fps} />}
      {ENDING === "lock" && t >= T.wake && <LockScreen L={L} t={t} fps={fps} />}
    </AbsoluteFill>
  );
};
