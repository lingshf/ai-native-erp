import {
  calculateKeepOrDrop,
  keepOrDropInputSchema,
  type KeepOrDropInputs,
  type KeepOrDropResult,
} from "@erp/core/contracts/keep-or-drop";
import type { AiInterpretRequest } from "./index.ts";

/**
 * FAMA-23 `keepOrDrop` (D980): the only keys sent for this scope. The request's six inputs as they
 * passed the strict schema and the result the server recomputes from them with the page's own
 * function; no company, account, journal or party. A result sent by the page fails the schema.
 */
export interface KeepOrDropContext {
  readonly scope: "keepOrDrop";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: KeepOrDropInputs;
  readonly result: KeepOrDropResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function keepOrDropInputsOf({ scope }: AiInterpretRequest): KeepOrDropInputs | undefined {
  if (scope.kind !== "keepOrDrop") return undefined;
  const parsed = keepOrDropInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; there is no whole-set rule, so the result always has figures. */
export function acceptsKeepOrDrop(input: AiInterpretRequest): boolean {
  return keepOrDropInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readKeepOrDropContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<KeepOrDropContext> {
  const inputs = keepOrDropInputsOf(input);
  if (!inputs) throw new TypeError("keepOrDrop scope expected");
  return {
    scope: "keepOrDrop",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateKeepOrDrop(inputs),
  };
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. It states only
 * what the calculation shows (D980): no reasons, risks or advice beyond these figures.
 */
export const keepOrDropInstructions = [
  "Interpret the keep-or-drop decision in `context.result` for a management accountant, in plain",
  "text only. State the `decision` and quote the `change` (the company's profit change on dropping:",
  "`alternativeIncome` less the product's `segmentMargin`), the `segmentMargin` (contribution",
  "margin less the avoidable fixed cost) and the product's `operatingProfit`. When",
  "`allocatedFixedCost` is above 0, it is still incurred after dropping and moves to the other",
  "products, so a negative `operatingProfit` alone does not mean the product should be dropped;",
  "when it is 0, `operatingProfit` equals `segmentMargin`. Compare",
  "`companyProfit.keep` with `companyProfit.drop`. Draw no conclusion the figures do not show, such",
  "as effects on the other products' sales. Amounts are decimal strings.",
].join(" ");

/** FAMA-23 (D980): the registry entry; six fixed fields, no rows, nothing to refuse. */
export const keepOrDropScope = {
  accepts: acceptsKeepOrDrop,
  read: readKeepOrDropContext,
  rows: () => 1,
  maxRows: 1,
};
