import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModelV4 } from "@ai-sdk/provider";

const DEFAULT_DEEPSEEK_MODEL = "deepseek-chat";
const DEFAULT_NVIDIA_MODEL = "meta/llama-3.3-70b-instruct";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `${name} is not set. Add it to the .env file at the repository root (see .env.example), not inside apps/web.`,
    );
  }
  return value;
}

export function createDeepSeekModel(): LanguageModelV4 {
  return createOpenAICompatible({
    name: "deepseek",
    baseURL: "https://api.deepseek.com/v1",
    apiKey: requireEnv("DEEPSEEK_API_KEY"),
  }).chatModel(process.env.DEEPSEEK_MODEL ?? DEFAULT_DEEPSEEK_MODEL);
}

export function createNvidiaModel(): LanguageModelV4 {
  return createOpenAICompatible({
    name: "nvidia",
    baseURL: "https://integrate.api.nvidia.com/v1",
    apiKey: requireEnv("NVIDIA_API_KEY"),
  }).chatModel(process.env.NVIDIA_MODEL ?? DEFAULT_NVIDIA_MODEL);
}
