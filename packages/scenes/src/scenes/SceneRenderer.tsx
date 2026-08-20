import type { Visual, WordTiming } from "@repo/storyboard/schema";
import { BulletsScene } from "./BulletsScene";
import { ChartScene } from "./ChartScene";
import { CodeScene } from "./CodeScene";
import { CustomScene } from "./CustomScene";
import { DiagramScene } from "./DiagramScene";
import { IllustrationScene } from "./IllustrationScene";
import { MermaidScene } from "./MermaidScene";
import { TitleScene } from "./TitleScene";

export const SceneRenderer: React.FC<{ visual: Visual; captions: WordTiming[] }> = ({
  visual,
  captions,
}) => {
  switch (visual.type) {
    case "title":
      return <TitleScene {...visual} captions={captions} />;
    case "diagram":
      return <DiagramScene {...visual} captions={captions} />;
    case "bullets":
      return <BulletsScene {...visual} captions={captions} />;
    case "code":
      return <CodeScene {...visual} captions={captions} />;
    case "illustration":
      return <IllustrationScene {...visual} captions={captions} />;
    case "chart":
      return <ChartScene {...visual} captions={captions} />;
    case "mermaid":
      return <MermaidScene {...visual} captions={captions} />;
    case "custom":
      return <CustomScene {...visual} captions={captions} />;
    default:
      return assertNever(visual);
  }
};

function assertNever(visual: never): never {
  throw new Error(`Unhandled visual type: ${JSON.stringify(visual)}`);
}
