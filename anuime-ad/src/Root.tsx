import { Composition } from "remotion";
import { Ad } from "./Ad";
import { DURATION, FPS, H, W } from "./theme/tokens";

export const Root: React.FC = () => (
  <Composition id="AnUImeAd" component={Ad} durationInFrames={DURATION} fps={FPS} width={W} height={H} />
);
