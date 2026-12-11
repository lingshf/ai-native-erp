import {
  calculateMakeOrBuy,
  makeOrBuyInputSchema,
  type MakeOrBuyInputs,
  type MakeOrBuyResult,
} from "@erp/core/contracts/make-or-buy";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-21 `makeOrBuy` (D959): the only keys sent for this scope. The request's eight inputs as they
 * passed the strict schema and the result the server recomputes from them with the page's own
 * function; no company, account, journal or party. A result sent by the page fails the schema.
 */
export interface MakeOrBuyContext {
  readonly scope: "makeOrBuy";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: MakeOrBuyInputs;
  readonly result: MakeOrBuyResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function makeOrBuyInputsOf({ scope }: AiInterpretRequest): MakeOrBuyInputs | undefined {
  if (scope.kind !== "makeOrBuy") return undefined;
  const parsed = makeOrBuyInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; there is no whole-set rule, so the result always has figures. */
export function acceptsMakeOrBuy(input: AiInterpretRequest): boolean {
  return makeOrBuyInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readMakeOrBuyContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<MakeOrBuyContext> {
  const inputs = makeOrBuyInputsOf(input);
  if (!inputs) throw new TypeError("makeOrBuy scope expected");
  return {
    scope: "makeOrBuy",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateMakeOrBuy(inputs),
  };
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. It states only
 * what the calculation shows (D959): no reasons, risks or advice beyond these figures.
 */
export const makeOrBuyInstructions = [
  "Interpret the make-or-buy decision in `context.result` for a management accountant, in plain",
  "text only. State the `decision` and quote the `difference` (buy cost less the relevant cost of",
  "making), the relevant cost of making with its parts (`variableCost`, `avoidableFixedCost`,",
  "`opportunityCost`, the income the idle capacity earns only when the part is bought) and the",
  "`maximumPurchasePrice` (rounded to two places, so approximate). `fullCost.unitCost` includes",
  "`fullCost.allocatedFixedCost`, which is incurred either way and is irrelevant, and leaves out",
  "`make.opportunityCost`. The purchase price is an exact input, but `fullCost.unitCost` and",
  "`maximumPurchasePrice` are computed and rounded for display: decide only from `difference`,",
  "the exact total, and never by comparing unit amounts, even when two shown unit amounts are",
  "equal. Draw no conclusion the figures do not show, such as quality, supply or strategy.",
  "Amounts are decimal strings.",
].join(" ");

/** FAMA-21 (D959): the registry entry; eight fixed fields, no rows, nothing to refuse. */
export const makeOrBuyScope = {
  accepts: acceptsMakeOrBuy,
  read: readMakeOrBuyContext,
  rows: () => 1,
  maxRows: 1,
};
