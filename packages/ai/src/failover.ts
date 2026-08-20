import type { LanguageModelV4, LanguageModelV4Middleware } from "@ai-sdk/provider";

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function withFallback<T>(
  callPrimary: () => PromiseLike<T>,
  getFallback: () => LanguageModelV4,
  callFallback: (model: LanguageModelV4) => PromiseLike<T>,
): Promise<T> {
  let primaryError: unknown;
  try {
    return await callPrimary();
  } catch (error) {
    primaryError = error;
  }

  console.warn(
    `[ai] primary provider failed (${describe(primaryError)}) — retrying on fallback`,
  );

  try {
    return await callFallback(getFallback());
  } catch (fallbackError) {
    throw new Error(
      `Both providers failed. Primary: ${describe(primaryError)} | Fallback: ${describe(fallbackError)}`,
      { cause: primaryError },
    );
  }
}

export function failoverMiddleware(
  getFallback: () => LanguageModelV4,
): LanguageModelV4Middleware {
  return {
    specificationVersion: "v4",
    wrapGenerate: ({ doGenerate, params }) =>
      withFallback(doGenerate, getFallback, (model) => model.doGenerate(params)),
    wrapStream: ({ doStream, params }) =>
      withFallback(doStream, getFallback, (model) => model.doStream(params)),
  };
}
