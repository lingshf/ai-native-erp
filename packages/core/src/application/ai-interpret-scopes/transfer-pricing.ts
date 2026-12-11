import {
  transferPricingFigures,
  transferPricingInputSchema,
  type TransferPricingFigures,
  type TransferPricingInputs,
} from "@erp/core/contracts/transfer-pricing";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-27 `transferPricing` (D1017): the only keys sent for this scope. The request's seven fields
 * as they passed the strict schema and the result the server recomputes from them with the page's
 * own function; no company, account, journal or ledger. A result sent by the page fails the schema.
 */
export interface TransferPricingContext {
  readonly scope: "transferPricing";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: TransferPricingInputs;
  readonly result: TransferPricingFigures;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function transferPricingInputsOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "transferPricing") return undefined;
  const parsed = transferPricingInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; there is no whole-set rule, so the result is always figures. */
export function acceptsTransferPricing(input: AiInterpretRequest): boolean {
  return transferPricingInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readTransferPricingContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<TransferPricingContext> {
  const inputs = transferPricingInputsOf(input);
  if (!inputs) throw new TypeError("transferPricing scope expected");
  return {
    scope: "transferPricing",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: transferPricingFigures(inputs),
  };
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. It states only
 * what the calculation shows (D1017): no reasons, risks or advice beyond these figures.
 */
export const transferPricingInstructions = [
  "Interpret the transfer between two profit centres in `context.result` for a management",
  "accountant, in plain text only. `range.minimumPrice` is the seller's variable cost plus the",
  "outside contribution it gives up per unit; `range.maximumPrice` is the buyer's outside price;",
  "`range.companyGain` is the company's gain from the transfer and does not depend on the price.",
  "Quote the minimum, the maximum, the company's gain and the `costPlus` price. For each of",
  "`market`, `costPlus` and `negotiated` (null when no price suits both), say who accepts, from",
  "`sellerAccepts` and `buyerAccepts`; word each profit change by its `sellerEffect` or",
  "`buyerEffect` (gain, zero or loss), never by the shown sign. If `goalConflict` is true, say a",
  "transfer good for the company does not happen at that price. The price does not change",
  "`range.companyGain`; it only sets each division's profit change and whether each accepts.",
  "Rounded figures need not add up to the cent; never subtract shown figures. Draw no conclusion",
  "the figures do not show. Amounts are decimal strings.",
].join(" ");

/** FAMA-27 (D1017): the registry entry; seven fixed fields, no rows, nothing refused. */
export const transferPricingScope = {
  accepts: acceptsTransferPricing,
  read: readTransferPricingContext,
  rows: () => 1,
  maxRows: 1,
};
