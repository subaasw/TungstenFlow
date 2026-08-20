import "./index.css";
import { FPS, VIDEO_HEIGHT, VIDEO_WIDTH, type TimedStoryboard } from "@repo/storyboard/schema";
import { Composition } from "remotion";
import { StoryboardVideo, type StoryboardVideoProps } from "./StoryboardVideo";
import { sampleStoryboard } from "./sampleStoryboard";

export const COMPOSITION_ID = "Storyboard";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id={COMPOSITION_ID}
      component={StoryboardVideo}
      durationInFrames={FPS * 10}
      fps={FPS}
      width={VIDEO_WIDTH}
      height={VIDEO_HEIGHT}
      defaultProps={{ storyboard: sampleStoryboard } satisfies StoryboardVideoProps}
      calculateMetadata={({ props }) => {
        const storyboard: TimedStoryboard = props.storyboard;
        const total = storyboard.scenes.reduce((sum, scene) => sum + scene.durationInFrames, 0);
        return {
          durationInFrames: Math.max(1, total),
          fps: storyboard.fps || FPS,
        };
      }}
    />
  );
};
