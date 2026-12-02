import { randomUUID } from "node:crypto";
import {
  AiAssistantService,
  type AiContext,
  type AiPort,
  type AiReads,
  type AiRequest,
} from "@erp/core/application";
import type { AiStatusDto } from "@erp/core/contracts";
import type { AiProvider } from "./index.ts";
import { DemoAiAdapter } from "./demo-ai.ts";

export interface AiSettings {
  readonly provider: AiProvider;
  readonly model?: string | undefined;
  readonly timeout?: string | undefined;
}
export type CopilotFactory = (options: { model: string; provider: "copilot" }) => Promise<AiPort>;

const copilotAdapter: CopilotFactory = async (options) =>
  new (await import("./copilot-ai.ts")).CopilotAiAdapter(options);

/**
 * D849: picks the AI adapter. `demo` needs no model and never calls the copilot factory; `copilot`
 * still needs an explicit non-auto `AI_MODEL`. Without a database or a valid timeout, AI is off.
 */
export async function composeAiAssistant(
  settings: AiSettings,
  reads: AiReads | undefined,
  copilot: CopilotFactory = copilotAdapter,
): Promise<{ aiProvider: AiStatusDto["provider"]; assistant?: AiAssistantService }> {
  const timeout = Number(settings.timeout ?? "30000");
  const model = settings.model?.trim();
  if (!reads || !Number.isInteger(timeout) || timeout < 1 || timeout > 300000)
    return { aiProvider: "off" };
  if (settings.provider === "copilot" && (!model || model === "auto")) return { aiProvider: "off" };
  const port =
    settings.provider === "demo"
      ? new DemoAiAdapter()
      : await copilot({ model: settings.model ?? "", provider: "copilot" });
  return {
    aiProvider: settings.provider,
    assistant: new AiAssistantService(reads, port, { id: randomUUID }, timeout),
  };
}

/** The worker executor's AI reads, shared by `main.ts` and the GUI test server. */
export function executorAiReads(services: {
  aiContext: Record<"draft" | "explain", (input: AiRequest) => Promise<AiContext>>;
  journals: { preview: AiReads["preview"] };
}): AiReads {
  return {
    context: (mode, input) => services.aiContext[mode](input),
    preview: services.journals.preview,
  };
}
