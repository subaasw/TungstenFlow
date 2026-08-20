import { Audio } from "@remotion/media";
import type { TimedStoryboard } from "@repo/storyboard/schema";
import { AbsoluteFill, Series, interpolate, staticFile, useCurrentFrame } from "remotion";
import { SceneRenderer } from "./scenes/SceneRenderer";
import { ThemeContext, createTheme, useTheme } from "./scenes/theme";

const SHOW_CAPTIONS = false;

export type StoryboardVideoProps = {
  storyboard: TimedStoryboard;
};

export const StoryboardVideo: React.FC<StoryboardVideoProps> = ({ storyboard }) => {
  const theme = createTheme(storyboard.design);

  return (
    <ThemeContext.Provider value={theme}>
    <AbsoluteFill style={{ backgroundColor: theme.background }}>
      <Series>
        {storyboard.scenes.map((scene) => (
          <Series.Sequence
            key={scene.id}
            durationInFrames={scene.durationInFrames}
            name={`${scene.id} (${scene.visual.type})`}
          >
            <SceneRenderer visual={scene.visual} captions={scene.captions} />
            {/* Empty for the sample storyboard, which has no generated audio. */}
            {scene.audioPath ? <Audio src={staticFile(scene.audioPath)} /> : null}
            {SHOW_CAPTIONS ? <Captions scene={scene} fps={storyboard.fps} /> : null}
          </Series.Sequence>
        ))}
      </Series>
    </AbsoluteFill>
    </ThemeContext.Provider>
  );
};

const Captions: React.FC<{ scene: TimedStoryboard["scenes"][number]; fps: number }> = ({
  scene,
  fps,
}) => {
  const theme = useTheme();
  const frame = useCurrentFrame();
  const seconds = frame / fps;

  if (scene.captions.length === 0) return null;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        padding: "0 160px 70px",
        opacity: interpolate(frame, [0, fps * 0.3], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        }),
      }}
    >
      <p
        style={{
          fontFamily: theme.fontFamily,
          fontSize: 40,
          lineHeight: 1.45,
          textAlign: "center",
          color: theme.ink,
          backgroundColor: "rgba(253, 250, 243, 0.88)",
          borderRadius: 18,
          padding: "18px 30px",
          margin: 0,
          maxWidth: "80%",
        }}
      >
        {scene.captions.map((word, i) => {
          const spoken = seconds >= word.startSec;
          const current = seconds >= word.startSec && seconds < word.endSec;
          return (
            <span
              key={i}
              style={{
                color: current ? theme.accent : spoken ? theme.ink : theme.muted,
                fontWeight: current ? 700 : 400,
              }}
            >
              {word.text}{" "}
            </span>
          );
        })}
      </p>
    </AbsoluteFill>
  );
};
