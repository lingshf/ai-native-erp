import {
  DomainError,
  intentOrderCommand,
  intentQuoteCommand,
  type AiIntentContext,
  type AiIntentIssue,
  type AiIntentKind,
  type AiIntentOrder,
  type AiIntentQuote,
} from "@erp/core/domain";
import type { TradeDocumentService } from "./trade-documents.ts";
import type { TradeQuoteService } from "./trade-quotes.ts";

export const invalidIntent = (kind: AiIntentKind | null, issues: readonly AiIntentIssue[]) => ({
  status: "invalid" as const,
  kind,
  issues,
});

/** A preview rejection keeps its own path and `api.error.<scope>.<rule>` code (AI-02 AC2). */
function previewIssue(error: DomainError): AiIntentIssue {
  if (!error.issue)
    return {
      path: [],
      code: error.code === "CONFLICT" ? "api.error.conflict" : "api.error.invalidRequest",
    };
  const scope = "scope" in error.issue ? error.issue.scope : "account";
  return {
    path: error.issue.path.split(".").map((part) => (/^\d+$/u.test(part) ? Number(part) : part)),
    code: `api.error.${scope}.${error.issue.rule}`,
  };
}
export async function previewed<T>(kind: AiIntentKind, work: () => Promise<T>) {
  try {
    return { preview: await work() };
  } catch (error) {
    if (!(error instanceof DomainError) || !["INVALID_INPUT", "CONFLICT"].includes(error.code))
      throw error;
    return { failed: invalidIntent(kind, [previewIssue(error)]) };
  }
}

export interface AiIntentTradeReads {
  orderPreview: TradeDocumentService["previewOrder"];
  quotePreview: TradeQuoteService["previewQuote"];
}

/**
 * AI-07 (D865 ②): order and quote candidates. The number is a fresh upper-case UUID v4 used only
 * for the read-only preview; `previewOnly` names it so the handoff leaves the form's number empty.
 */
export async function orderCandidate(
  output: AiIntentOrder,
  id: string,
  context: AiIntentContext,
  reads: AiIntentTradeReads,
) {
  const previewCommand = intentOrderCommand(output, id.toUpperCase(), context);
  const checked = await previewed("order", () => reads.orderPreview(previewCommand));
  if ("failed" in checked) return checked.failed;
  return {
    status: "candidate" as const,
    kind: "order" as const,
    target: { page: "tradeOrders" as const, side: output.side },
    previewCommand,
    previewOnly: ["orderId"] as ["orderId"],
    ...checked,
    explanation: output.explanation,
  };
}

export async function quoteCandidate(
  output: AiIntentQuote,
  id: string,
  context: AiIntentContext,
  reads: AiIntentTradeReads,
) {
  const previewCommand = intentQuoteCommand(output, id.toUpperCase(), context);
  const checked = await previewed("quote", () => reads.quotePreview(previewCommand));
  if ("failed" in checked) return checked.failed;
  return {
    status: "candidate" as const,
    kind: "quote" as const,
    target: { page: "tradeQuotes" as const },
    previewCommand,
    previewOnly: ["quoteId"] as ["quoteId"],
    ...checked,
    explanation: output.explanation,
  };
}
