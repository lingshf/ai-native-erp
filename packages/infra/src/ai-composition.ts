import { randomUUID } from "node:crypto";
import {
  AiAssistantService,
  AiBudgetDraftService,
  type AiBudgetDraftReads,
  AiIntentService,
  AiInterpretService,
  type AiInterpretReads,
  AiSettlementSuggestService,
  type AiSettlementSuggestReads,
  type AiContext,
  type AiIntentReads,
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
/** The AI reads for every mode; `intent` holds the AI-02 context and both read-only previews. */
export type AiModeReads = AiReads & {
  readonly intent: AiIntentReads;
  readonly interpret: AiInterpretReads;
  readonly budgetDraft: AiBudgetDraftReads;
  readonly match: AiSettlementSuggestReads;
};
export interface ComposedAi {
  readonly aiProvider: AiStatusDto["provider"];
  readonly assistant?: AiAssistantService;
  readonly aiIntent?: AiIntentService;
  readonly aiInterpret?: AiInterpretService;
  readonly aiBudgetDraft?: AiBudgetDraftService;
  readonly aiSettlementSuggest?: AiSettlementSuggestService;
}
export type CopilotFactory = (options: { model: string; provider: "copilot" }) => Promise<AiPort>;

const copilotAdapter: CopilotFactory = async (options) =>
  new (await import("./copilot-ai.ts")).CopilotAiAdapter(options);

/**
 * D849: picks the AI adapter. `demo` needs no model and never calls the copilot factory; `copilot`
 * still needs an explicit non-auto `AI_MODEL`. Without a database or a valid timeout, AI is off.
 * D851: draft, explain and intent share one adapter instance, hence its single call slot; so does
 * interpret (D852), budget-draft (D861) and match (D866).
 */
export async function composeAiAssistant(
  settings: AiSettings,
  reads: AiModeReads | undefined,
  copilot: CopilotFactory = copilotAdapter,
): Promise<ComposedAi> {
  const timeout = Number(settings.timeout ?? "30000");
  const model = settings.model?.trim();
  if (!reads || !Number.isInteger(timeout) || timeout < 1 || timeout > 300000)
    return { aiProvider: "off" };
  if (settings.provider === "copilot" && (!model || model === "auto")) return { aiProvider: "off" };
  const port =
    settings.provider === "demo"
      ? new DemoAiAdapter()
      : await copilot({ model: settings.model ?? "", provider: "copilot" });
  const tools = { id: randomUUID };
  return {
    aiProvider: settings.provider,
    assistant: new AiAssistantService(reads, port, tools, timeout),
    aiIntent: new AiIntentService(reads.intent, port, tools, timeout),
    aiInterpret: new AiInterpretService(reads.interpret, port, timeout),
    aiBudgetDraft: new AiBudgetDraftService(reads.budgetDraft, port, timeout),
    aiSettlementSuggest: new AiSettlementSuggestService(reads.match, port, tools, timeout),
  };
}

/** The worker executor's AI reads, shared by `main.ts` and the GUI test server. */
export function executorAiReads(services: {
  aiContext: Record<"draft" | "explain", (input: AiRequest) => Promise<AiContext>> & {
    intent: AiIntentReads["context"];
    interpret: AiInterpretReads["context"];
    budgetDraft: AiBudgetDraftReads["context"];
    settlementMatch: AiSettlementSuggestReads["context"];
    intentTaxCodes: AiIntentReads["productTaxCodes"];
  };
  journals: { preview: AiReads["preview"] };
  tradeDocs: {
    preview: AiIntentReads["invoicePreview"];
    previewSettlement: AiSettlementSuggestReads["preview"];
    previewOrder: AiIntentReads["orderPreview"];
    openItems: AiIntentReads["settlementItems"];
  };
  fx: { currency: AiIntentReads["settlementCurrency"] };
  tradeQuotes: { previewQuote: AiIntentReads["quotePreview"] };
  inventoryCounts: { previewDraft: AiIntentReads["countPreview"] };
}): AiModeReads {
  return {
    context: (mode, input) => services.aiContext[mode](input),
    preview: services.journals.preview,
    intent: {
      context: services.aiContext.intent,
      journalPreview: services.journals.preview,
      invoicePreview: services.tradeDocs.preview,
      orderPreview: services.tradeDocs.previewOrder,
      quotePreview: services.tradeQuotes.previewQuote,
      countPreview: services.inventoryCounts.previewDraft,
      productTaxCodes: services.aiContext.intentTaxCodes,
      // AI-13 (D906): the open items and settlement preview the worker already binds for AI-08.
      settlementItems: services.tradeDocs.openItems,
      settlementPreview: services.tradeDocs.previewSettlement,
      settlementCurrency: services.fx.currency,
    },
    interpret: { context: services.aiContext.interpret },
    budgetDraft: { context: services.aiContext.budgetDraft },
    match: {
      context: services.aiContext.settlementMatch,
      preview: services.tradeDocs.previewSettlement,
    },
  };
}
