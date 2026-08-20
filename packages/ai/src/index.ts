import { wrapLanguageModel } from "ai";
import type { LanguageModelV4 } from "@ai-sdk/provider";
import { failoverMiddleware } from "./failover.ts";
import { createDeepSeekModel, createNvidiaModel } from "./providers.ts";
import { quietExpectedWarnings } from "./warnings.ts";

let cached: LanguageModelV4 | undefined;

export function getModel(): LanguageModelV4 {
  quietExpectedWarnings();
  cached ??= wrapLanguageModel({
    model: createDeepSeekModel(),
    middleware: failoverMiddleware(createNvidiaModel),
  });
  return cached;
}

export { failoverMiddleware } from "./failover.ts";
export { quietExpectedWarnings } from "./warnings.ts";
export { createDeepSeekModel, createNvidiaModel } from "./providers.ts";
