import { VOICES } from "@repo/storyboard";
import { Studio } from "./Studio";

export default function Home() {
  return <Studio voices={VOICES.map((voice) => ({ ...voice }))} />;
}
