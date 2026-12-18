import {
  calculateFundingNeedForecast,
  type FundingNeedForecastContextResult,
  type FundingNeedForecastInput,
  type FundingNeedForecastInvalid,
  fundingNeedForecastClaimFigures,
  fundingNeedForecastClaimText,
  fundingNeedForecastContextResult,
  fundingNeedForecastFieldText,
  fundingNeedForecastInputSchema,
  fundingNeedForecastTeaching,
} from "../funding-need-forecast.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-70 `fundingNeedForecast` (D1278): the only keys sent for this scope. The request's input
 * as it passed the strict schema and the whitelisted result the server recomputes from it with
 * the page's own function, its `claims` included; or the whole-set rule it breaks, which is
 * refused before the model is asked (as MA-27's).
 */
export interface FundingNeedForecastContext {
  readonly scope: "fundingNeedForecast";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: FundingNeedForecastInput;
  readonly result: FundingNeedForecastContextResult | FundingNeedForecastInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function fundingNeedForecastInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "fundingNeedForecast") return undefined;
  const parsed = fundingNeedForecastInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the seven inputs, every field rule met; the whole-set rule is judged later. */
export function acceptsFundingNeedForecast(request: AiInterpretRequest): boolean {
  return fundingNeedForecastInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1278). */
export async function readFundingNeedForecastContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<FundingNeedForecastContext> {
  const input = fundingNeedForecastInputOf(request);
  const calculated = input ? calculateFundingNeedForecast(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("fundingNeedForecast scope expected");
  return {
    scope: "fundingNeedForecast",
    teaching: request.teaching,
    language: request.language,
    input,
    result:
      calculated.status === "invalid" ? calculated : fundingNeedForecastContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function fundingNeedForecastRefusal(context: AiInterpretContext) {
  if (context.scope !== "fundingNeedForecast" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `fundingNeedForecastClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const fundingNeedForecastInstructions = [
  "Interpret MA-29's funding need forecast by the percentage of sales in `context.result` for an",
  "accountant, in plain text only. `input.baseSales` and `forecastSales` are last year's and",
  "next year's sales; `operatingAssets` and `operatingLiabilities` (spontaneous liabilities)",
  "are last year's and move in proportion to sales; `netProfitMargin` and `payoutRatio` are",
  "percentages; `financialAssets` are the financial assets available. `result.salesChange` is",
  "the change in sales, `operatingAssetIncrease` and `operatingLiabilityIncrease` the changes",
  "they bring, `totalFinancingNeed` the increase in net operating assets,",
  "`retainedEarningsIncrease` forecast sales times the margin times one less the payout, and",
  "`externalFinancing` the total need less the financial assets and the retained earnings",
  "increase (negative is a surplus). Amounts are yuan and signed. Answer in this order (D1278):",
  "the facts (the seven inputs); the claims listed at the end of this instruction; the changes",
  "in operating assets and liabilities; then the principles. Say each amount once. Say only",
  "those claims, word for word. `result.claims` holds three: `sales`, `financing` and `offsets`",
  "(`present` when the financial assets or the retained earnings increase meet part of the need,",
  "`absent` when both are 0.00). Only when falling sales still need external financing do the",
  "claims give the reason, that spontaneous liabilities fall more; never give a reason of your",
  "own. Never discuss the external financing sales growth ratio, the sustainable or",
  "internal growth rate, how to raise the funds or the capital structure, which dividend policy",
  "is better, or financial assets and liabilities moving with sales; never call a negative total",
  "financing need a need to raise funds, never say a surplus needs external financing, and never",
  "call a need to raise funds a surplus. Do not discuss posting. Figures are decimal strings.",
  ...fundingNeedForecastTeaching("en"),
].join(" ");

/** The claims this result allows: the claim words for `result.claims`, in the answer's order. */
export function fundingNeedForecastClaimsInstruction(
  input: FundingNeedForecastInput,
  result: FundingNeedForecastContextResult,
) {
  const figures = fundingNeedForecastClaimFigures(
    result,
    fundingNeedForecastFieldText(input.financialAssets),
  );
  const text = fundingNeedForecastClaimText("en", result.claims, figures);
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-70 (D1278): the registry entry; one row; the whole-set rule is refused (as MA-27's). */
export const fundingNeedForecastScope = {
  accepts: acceptsFundingNeedForecast,
  read: readFundingNeedForecastContext,
  rows: () => 1,
  maxRows: 1,
  refusal: fundingNeedForecastRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "fundingNeedForecast" && !("status" in context.result)
      ? fundingNeedForecastClaimsInstruction(context.input, context.result)
      : "",
};
