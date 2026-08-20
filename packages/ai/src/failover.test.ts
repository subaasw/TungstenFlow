import assert from "node:assert/strict";
import test from "node:test";
import type { LanguageModelV4 } from "@ai-sdk/provider";
import { failoverMiddleware } from "./failover.ts";

const params = {} as Parameters<LanguageModelV4["doGenerate"]>[0];

function fakeModel(result: unknown): LanguageModelV4 {
  return {
    doGenerate: async () => result,
    doStream: async () => result,
  } as unknown as LanguageModelV4;
}

async function invokeGenerate(
  fallback: LanguageModelV4,
  doGenerate: () => Promise<unknown>,
) {
  const middleware = failoverMiddleware(() => fallback);
  return await middleware.wrapGenerate!({
    doGenerate,
    doStream: async () => {
      throw new Error("unused");
    },
    params,
    model: fakeModel("primary"),
  } as never);
}

test("uses the primary result and never touches the fallback", async () => {
  let fallbackCalls = 0;
  const fallback = {
    doGenerate: async () => {
      fallbackCalls++;
      return "fallback";
    },
  } as unknown as LanguageModelV4;

  const result = await invokeGenerate(fallback, async () => "primary");

  assert.equal(result, "primary");
  assert.equal(fallbackCalls, 0);
});

test("falls back when the primary throws", async () => {
  const result = await invokeGenerate(fakeModel("fallback"), async () => {
    throw new Error("deepseek down");
  });

  assert.equal(result, "fallback");
});

test("reports both failures when the fallback throws too", async () => {
  const failing = {
    doGenerate: async () => {
      throw new Error("nvidia rate limited");
    },
  } as unknown as LanguageModelV4;

  await assert.rejects(
    invokeGenerate(failing, async () => {
      throw new Error("deepseek down");
    }),
    (error: Error) =>
      error.message.includes("deepseek down") &&
      error.message.includes("nvidia rate limited"),
  );
});

test("streaming failover retries on the fallback model", async () => {
  const middleware = failoverMiddleware(() => fakeModel("fallback stream"));

  const result = await middleware.wrapStream!({
    doStream: async () => {
      throw new Error("deepseek stream failed");
    },
    doGenerate: async () => {
      throw new Error("unused");
    },
    params,
    model: fakeModel("primary"),
  } as never);

  assert.equal(result, "fallback stream");
});
