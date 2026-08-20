import { existsSync } from "node:fs";
import { join } from "node:path";
import type { NextConfig } from "next";

const rootEnv = join(process.cwd(), "..", "..", ".env");
if (existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv);
}

const nextConfig: NextConfig = {
  serverExternalPackages: [
    "@repo/render",
    "@repo/storyboard",
    "@remotion/bundler",
    "@remotion/renderer",
    "msedge-tts",
  ],
};

export default nextConfig;
