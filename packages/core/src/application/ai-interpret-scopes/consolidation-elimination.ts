import {
  type ConsolidationEliminationInputs,
  type ConsolidationEliminationResult,
  calculateConsolidationElimination,
} from "@erp/core/contracts/consolidation-elimination";
import { consolidationEliminationInputSchema } from "@erp/core/contracts/consolidation-elimination-schema";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-31 `consolidationElimination` (D1046): the only keys sent for this scope. The request's
 * inputs as they passed the strict schema and the result the server recomputes from them with the
 * page's own function; no company name or code, account balance, voucher, ledger or sample id. A
 * result sent by the page fails the schema.
 */
export interface ConsolidationEliminationContext {
  readonly scope: "consolidationElimination";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly inputs: ConsolidationEliminationInputs;
  readonly result: ConsolidationEliminationResult;
}

/** The well-formed inputs, or undefined; the route has already parsed them the same way (D911). */
function consolidationInputsOf({
  scope,
}: AiInterpretRequest): ConsolidationEliminationInputs | undefined {
  if (scope.kind !== "consolidationElimination") return undefined;
  const parsed = consolidationEliminationInputSchema.safeParse(scope.inputs);
  return parsed.success ? parsed.data : undefined;
}

/** Every field is well-formed; the whole-set rules are refused with a 200 (D912). */
export function acceptsConsolidationElimination(input: AiInterpretRequest): boolean {
  return consolidationInputsOf(input) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readConsolidationEliminationContext(
  _repo: unknown,
  input: AiInterpretRequest,
): Promise<ConsolidationEliminationContext> {
  const inputs = consolidationInputsOf(input);
  if (!inputs) throw new TypeError("consolidationElimination scope expected");
  return {
    scope: "consolidationElimination",
    teaching: input.teaching,
    language: input.language,
    inputs,
    result: calculateConsolidationElimination(inputs),
  };
}

/** The whole-set rules' issues, which the model must not be asked about; undefined otherwise. */
export function consolidationEliminationRefusal(context: AiInterpretContext) {
  if (context.scope !== "consolidationElimination" || context.result.status !== "invalid")
    return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope; ai-interpret.ts adds the shared rules. It states only
 * what the calculation shows (D1046): no judgement on control or the scope of consolidation.
 */
export const consolidationEliminationInstructions = [
  "Interpret the consolidation worksheet in `context.result` for a financial accountant, in plain",
  "text only. Quote `shareOfNetAssets` against the cost and the `goodwill`. Explain why the",
  "parent's cost-method investment is first adjusted to the equity method on the worksheet:",
  "`incomeShare` against `costMethodIncome` and `dividendShare`, giving `adjustedInvestment`.",
  "Then walk through the `entries` in order: the investment against the subsidiary's equity",
  "(`subsidiaryEndingEquity`, `nciEnding`), the investment income against the distributions",
  "(`nciIncome`), the intra-group sale eliminated in full and the `unrealizedProfit` left in",
  "inventory, which the parent bears in full on a downstream sale. Quote `consolidatedNetIncome`",
  "and its split into `attributableToParent` and `nciIncome`. Each parent share is rounded to",
  "the cent on the accumulated balance; 少数股东的数由总额减母公司份额得到 (each",
  "non-controlling figure is the total less the parent's share), so never multiply or subtract",
  "shown values. Draw no conclusion the figures do not show. Amounts are decimal strings.",
].join(" ");

/** FAMA-31 (D1046): the registry entry; one row; the whole-set rules are refused. */
export const consolidationEliminationScope = {
  accepts: acceptsConsolidationElimination,
  read: readConsolidationEliminationContext,
  rows: () => 1,
  maxRows: 1,
  refusal: consolidationEliminationRefusal,
};
