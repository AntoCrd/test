import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT_FAMILY, TIMELINE } from "./config";
import { Format, LAYOUTS } from "./layout";
import { Sound } from "./components/Sound";
import { easeInOut, prog } from "./lib/anim";
import { Ending } from "./scenes/Ending";
import { Opening } from "./scenes/Opening";
import { StoryInRing } from "./scenes/Story";

export type RecapProps = { format: Format; music?: boolean | string };

export const Recap: React.FC<RecapProps> = ({ format, music = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = LAYOUTS[format];
  const t = frame / fps;
  const T = TIMELINE;
  // boucle : 2027 s'efface au noir, puis la toute première image (janvier 2026) revient
  const endOut = prog(t, T.end - 0.75, T.end - 0.38, easeInOut);
  const loopIn = prog(t, T.end - 0.36, T.end - 0.02, easeInOut);

  return (
    <AbsoluteFill style={{ background: COLORS.background, fontFamily: FONT_FAMILY, WebkitFontSmoothing: "antialiased", overflow: "hidden" }}>
      <Sound music={music} />
      {t < T.open + 0.6 && <Opening L={L} t={t} fps={fps} />}
      {t >= T.close && endOut < 1 && (
        <AbsoluteFill style={{ opacity: 1 - endOut }}>
          <Ending L={L} t={t} fps={fps} />
        </AbsoluteFill>
      )}
      {t >= T.open && t < T.close + 0.6 && <StoryInRing L={L} t={t} fps={fps} />}
      {loopIn > 0 && (
        <AbsoluteFill style={{ opacity: loopIn }}>
          <Opening L={L} t={0} fps={fps} />
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
