import React from "react";
import { Composition } from "remotion";
import { TIMELINE } from "./config";
import { LAYOUTS } from "./layout";
import { Recap, RecapProps } from "./Recap";

export const Root: React.FC = () => (
  <Composition
    id="Recap"
    component={Recap}
    fps={TIMELINE.fps}
    durationInFrames={Math.round(TIMELINE.end * TIMELINE.fps)}
    width={1080}
    height={1920}
    defaultProps={{ format: "vertical" } as RecapProps}
    calculateMetadata={({ props }) => ({ width: LAYOUTS[props.format].W, height: LAYOUTS[props.format].H })}
  />
);
