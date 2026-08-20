const EXPECTED = [
  /responseFormat.*not supported/i,
  /JSON response format schema is only supported with structuredOutputs/i,
];

let installed = false;

export function quietExpectedWarnings(): void {
  if (installed) return;
  installed = true;

  globalThis.AI_SDK_LOG_WARNINGS = ({ warnings, provider, model }) => {
    const surprising = warnings.filter((warning) => {
      const text = "message" in warning ? String(warning.message) : JSON.stringify(warning);
      return !EXPECTED.some((pattern) => pattern.test(text));
    });

    if (surprising.length === 0) return;

    for (const warning of surprising) {
      const text = "message" in warning ? String(warning.message) : JSON.stringify(warning);
      console.warn(`[ai] ${provider ?? "provider"}/${model ?? "model"}: ${text}`);
    }
  };
}
