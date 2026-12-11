import {
  type ConsolidationEliminationAnswerClaims,
  type ConsolidationEliminationInputs,
  type ConsolidationEliminationResult,
  calculateConsolidationElimination,
  consolidationEliminationAnswerClaims,
  consolidationWhollyOwned,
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
 * What the model is told about this scope; ai-interpret.ts adds the shared rules, and
 * `consolidationEliminationClaimsInstruction` the adjustment, entries and net income split this
 * result has. It states only what the calculation shows (D1046): no judgement on control or the
 * scope of consolidation.
 */
export const consolidationEliminationInstructions = [
  "Interpret the consolidation worksheet in `context.result` for a financial accountant, in plain",
  "text only. Quote `shareOfNetAssets` against the cost and the `goodwill`. Then explain the",
  "adjustment to the equity method and the `entries` only as the claims at the end of this",
  "instruction allow. Each parent share is rounded to the cent on the accumulated balance, so",
  "never multiply or subtract shown values. Draw no conclusion the figures do not show. Amounts",
  "are decimal strings.",
].join(" ");

const equityMethodSentences: Record<ConsolidationEliminationAnswerClaims["costToEquity"], string> =
  {
    both: "Explain why the parent's cost-method investment is first adjusted to the equity method on the worksheet: `incomeShare` against `costMethodIncome` and `dividendShare`, giving `adjustedInvestment`.",
    incomeOnly:
      "Explain why the parent's cost-method investment is first adjusted to the equity method on the worksheet: the `incomeShare` gives `adjustedInvestment`; no dividend was declared, so none is reversed.",
    dividendOnly:
      "Explain why the parent's cost-method investment is first adjusted to the equity method on the worksheet: the income share is zero, so no investment income is recognised; reversing the `dividendShare` gives `adjustedInvestment`.",
    none: "The investment is the same under the cost and the equity method: say the worksheet needs no adjusting entry, and explain no adjustment to the equity method.",
  };

/**
 * The income elimination as its lines have it (#905 review): a loss is never called income, and
 * only an entry with an `investmentIncome` line is said to have investment income. A wholly owned
 * subsidiary (D1160) names no `nciIncome` beside the distributions.
 */
function incomeEliminationPart(
  { incomeElimination, incomeAccount, incomeLoss }: ConsolidationEliminationAnswerClaims,
  wholly: boolean,
): string | undefined {
  const income =
    incomeAccount === "investmentIncome"
      ? "the investment income"
      : "the `nciIncome` (there is no investment income)";
  const loss = "(do not call the loss income)";
  switch (incomeElimination) {
    case "incomeAndDistributions":
      if (incomeLoss)
        return `the loss and the distributions, both taken out of retained earnings ${loss}`;
      if (incomeAccount !== "investmentIncome") return `${income} against the distributions`;
      return wholly
        ? "the investment income against the distributions"
        : "the investment income against the distributions (`nciIncome`)";
    case "incomeOnly":
      if (incomeLoss)
        return `the loss taken out of retained earnings, with no distributions to offset ${loss}`;
      return `${income} carried to retained earnings, with no distributions to offset`;
    case "distributionsOnly":
      return "the distributions taken out of retained earnings, with no investment income";
    case "none":
      return undefined;
  }
}

/**
 * The consolidated net income and, below 100 %, its split with the non-controlling interest
 * (D1160, FA13-7: a wholly owned subsidiary has none, so no non-controlling figure is named).
 */
function netIncomeSentence(wholly: boolean): string {
  return wholly
    ? "The subsidiary is wholly owned: there is no non-controlling interest. Quote `consolidatedNetIncome` as all attributable to the parent and name no non-controlling figure."
    : "Quote `consolidatedNetIncome` and its split into `attributableToParent` and `nciIncome`; 少数股东的数由总额减母公司份额得到 (each non-controlling figure is the total less the parent's share).";
}

/**
 * AUDIT-05 (D1152, FA13-5, FA13-6): the adjustment to the equity method and the order of the
 * `entries`, naming only the entries and lines `consolidationEliminationAnswerClaims` finds; then
 * the net income as `consolidationWhollyOwned` allows (AUDIT-11, D1160, FA13-7).
 */
export function consolidationEliminationClaimsInstruction(
  claims: ConsolidationEliminationAnswerClaims,
  wholly: boolean,
): string {
  const parts = [
    claims.investmentElimination &&
      (wholly
        ? "the investment against the subsidiary's equity (`subsidiaryEndingEquity`)"
        : "the investment against the subsidiary's equity (`subsidiaryEndingEquity`, `nciEnding`)"),
    incomeEliminationPart(claims, wholly),
    claims.intraSales && "the intra-group sale eliminated in full",
    claims.unrealizedProfit &&
      "the `unrealizedProfit` left in inventory, which the parent bears in full on a downstream sale",
  ].filter((part): part is string => typeof part === "string");
  const walk =
    parts.length > 0 ? `Then walk through the \`entries\` in order: ${parts.join("; ")}. ` : "";
  return `Claims allowed for this result: ${equityMethodSentences[claims.costToEquity]} ${walk}${netIncomeSentence(wholly)} Say nothing of any other entry.`;
}

/** FAMA-31 (D1046): the registry entry; one row; the whole-set rules are refused. */
export const consolidationEliminationScope = {
  accepts: acceptsConsolidationElimination,
  read: readConsolidationEliminationContext,
  rows: () => 1,
  maxRows: 1,
  refusal: consolidationEliminationRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "consolidationElimination" && context.result.status === "ok"
      ? consolidationEliminationClaimsInstruction(
          consolidationEliminationAnswerClaims(context.result),
          consolidationWhollyOwned(context.inputs),
        )
      : "",
};
