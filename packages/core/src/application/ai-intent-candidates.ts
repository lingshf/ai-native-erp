import {
  DomainError,
  intentOrderCommand,
  intentQuoteCommand,
  intentUnlistedProducts,
  type AiIntentContext,
  type AiIntentIssue,
  type AiIntentKind,
  type AiIntentOrder,
  type AiIntentQuote,
  type AiIntentTradeLine,
  type IntentProductTaxCodes,
} from "@erp/core/domain";
import type { TradeDocumentService } from "./trade-documents.ts";
import { FxError } from "./fx-errors.ts";
import { TradeInventoryError } from "./trade-inventory-errors.ts";
import type { TradeQuoteService } from "./trade-quotes.ts";

export const invalidIntent = (kind: AiIntentKind | null, issues: readonly AiIntentIssue[]) => ({
  status: "invalid" as const,
  kind,
  issues,
});

/**
 * A preview rejection keeps its own path and `api.error.<scope>.<rule>` code (AI-02 AC2); a count's
 * inventory rejection also keeps its reason and product state (D887).
 */
function previewIssue(kind: AiIntentKind, error: DomainError): AiIntentIssue {
  if (!error.issue)
    return {
      path: [],
      code: error.code === "CONFLICT" ? "api.error.conflict" : "api.error.invalidRequest",
    };
  const scope = "scope" in error.issue ? error.issue.scope : "account";
  return {
    path: error.issue.path.split(".").map((part) => (/^\d+$/u.test(part) ? Number(part) : part)),
    code: `api.error.${scope}.${error.issue.rule}`,
    ...(kind === "count" &&
      error instanceof TradeInventoryError && { params: inventoryParams(error) }),
  };
}
/** D887: the stocktake rejection's reason and, for a product, its state (unknown, notStock…). */
function inventoryParams({ reason, params }: TradeInventoryError) {
  const { productState } = params;
  return productState ? { reason, productState } : { reason };
}
/**
 * D915: a settlement's missing rate or FX policy (NOT_FOUND) is the company's data, not a missing
 * resource; it is answered like any other preview rejection, with the direct preview's code.
 */
const rejection = (kind: AiIntentKind, error: unknown): error is DomainError =>
  error instanceof DomainError &&
  (["INVALID_INPUT", "CONFLICT"].includes(error.code) ||
    (kind === "settlement" && error instanceof FxError));
export async function previewed<T>(kind: AiIntentKind, work: () => Promise<T>) {
  try {
    return { preview: await work() };
  } catch (error) {
    if (!rejection(kind, error)) throw error;
    return { failed: invalidIntent(kind, [previewIssue(kind, error)]) };
  }
}

export interface AiIntentTradeReads {
  orderPreview: TradeDocumentService["previewOrder"];
  quotePreview: TradeQuoteService["previewQuote"];
  /** The default tax codes of the named products, read by code (D865 AC3). */
  productTaxCodes(
    company: string,
    month: string,
    products: readonly string[],
  ): Promise<IntentProductTaxCodes>;
}

/** Products outside the context keep their own default tax code, never another code. */
function ownTaxCodes(
  lines: readonly AiIntentTradeLine[],
  context: AiIntentContext,
  reads: AiIntentTradeReads,
): Promise<IntentProductTaxCodes> {
  const unlisted = intentUnlistedProducts(lines, context);
  if (!unlisted.length) return Promise.resolve({});
  return reads.productTaxCodes(context.company.code, context.period.month, unlisted);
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
  const read = await ownTaxCodes(output.lines, context, reads);
  const previewCommand = intentOrderCommand(output, id.toUpperCase(), context, read);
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
  const read = await ownTaxCodes(output.lines, context, reads);
  const previewCommand = intentQuoteCommand(output, id.toUpperCase(), context, read);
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
