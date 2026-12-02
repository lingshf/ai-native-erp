import { vi } from "vitest";
import type { CopilotTextRuntime } from "../../src/copilot-ai.ts";
import type { SessionConfig } from "@github/copilot-sdk";

type Reply = { data: { content?: unknown } } | undefined;

/** Offline stand-in for the Copilot SDK client: one explicit model, no tools, a fixed answer. */
export function fakeCopilotRuntime(
  model: string,
  answer: string,
  overrides: Partial<Pick<CopilotTextRuntime, "stop" | "forceStop">> & { reply?: Reply } = {},
) {
  const seen: { config?: SessionConfig; sent?: string } = {};
  const stop = vi.fn(overrides.stop ?? (async () => []));
  const forceStop = vi.fn(overrides.forceStop ?? (async () => {}));
  const runtime: CopilotTextRuntime = {
    start: async () => {},
    getAuthStatus: async () => ({ isAuthenticated: true }),
    listModels: async () => [{ id: model }],
    createSession: async (config) => {
      seen.config = config;
      return {
        rpc: {
          tools: {
            initializeAndValidate: async () => {},
            getCurrentMetadata: async () => ({ tools: [] }),
          },
          model: { getCurrent: async () => ({ modelId: model }) },
        },
        sendAndWait: async (request) => {
          seen.sent = request.prompt;
          config.onEvent?.({
            type: "assistant.message",
            id: "event",
            timestamp: new Date().toISOString(),
            parentId: null,
            data: { messageId: "message", content: answer },
          });
          return (
            "reply" in overrides ? overrides.reply : { data: { content: answer } }
          ) as Awaited<
            ReturnType<Awaited<ReturnType<CopilotTextRuntime["createSession"]>>["sendAndWait"]>
          >;
        },
      };
    },
    stop,
    forceStop,
  };
  return { runtime, seen, stop, forceStop };
}
