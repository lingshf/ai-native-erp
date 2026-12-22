import {
  calculateFairValueMeasurement,
  type FairValueMeasurementContextResult,
  type FairValueMeasurementInput,
  type FairValueMeasurementInvalid,
  fairValueMeasurementClaimFigures,
  fairValueMeasurementClaimText,
  fairValueMeasurementContextResult,
  fairValueMeasurementInputSchema,
  fairValueMeasurementTeaching,
} from "../fair-value-measurement.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-82 `fairValueMeasurement` (D1321): the only keys sent for this scope. The request's input
 * as it passed the strict schema and the whitelisted result the server recomputes from it with
 * the page's own function, its `claims` included; or the whole-set rule it breaks, which is
 * refused before the model is asked (as MA-37's).
 */
export interface FairValueMeasurementContext {
  readonly scope: "fairValueMeasurement";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: FairValueMeasurementInput;
  readonly result: FairValueMeasurementContextResult | FairValueMeasurementInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function fairValueMeasurementInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "fairValueMeasurement") return undefined;
  const parsed = fairValueMeasurementInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the seven inputs, every field rule met; the whole-set rules are judged later. */
export function acceptsFairValueMeasurement(request: AiInterpretRequest): boolean {
  return fairValueMeasurementInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1321). */
export async function readFairValueMeasurementContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<FairValueMeasurementContext> {
  const input = fairValueMeasurementInputOf(request);
  const calculated = input ? calculateFairValueMeasurement(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("fairValueMeasurement scope expected");
  return {
    scope: "fairValueMeasurement",
    teaching: request.teaching,
    language: request.language,
    input,
    result:
      calculated.status === "invalid" ? calculated : fairValueMeasurementContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function fairValueMeasurementRefusal(context: AiInterpretContext) {
  if (context.scope !== "fairValueMeasurement" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `fairValueMeasurementClaimsInstruction` the claim this result allows (rules 23, 27).
 */
export const fairValueMeasurementInstructions = [
  "Interpret FA-40's fair value measurement in `context.result` for an accountant, in plain",
  "text only. One asset can be sold in market A or market B; every amount is per unit.",
  "`input.principalMarket` is `none`, `A` or `B`, as the user chose it; `priceA`,",
  "`transactionCostA` and `transportCostA` are market A's price, transaction costs and costs to",
  "transport the asset there, and the `B` keys the same for market B. `result.netA` and `netB`",
  "are price − transaction − transport costs; `priceLessTransportA` and `priceLessTransportB`",
  "are price − transport costs; `market` is the market used: the principal market when there is",
  "one, otherwise the one with the higher net; `fairValue` is its price less transport.",
  "Transaction costs only pick the market and never adjust fair value. Answer in this order",
  "(D1321): the facts (the six amounts and the principal market); the claim listed at the end",
  "of this instruction; then the principles. Say only that claim. Never discuss the fair value",
  "hierarchy (levels 1, 2 or 3), valuation techniques (market, income or cost approach), the",
  "highest and best use of a non-financial asset, the fair value of liabilities or own equity,",
  "day-one gains or losses, in which market the asset should be sold, or whether a market is",
  "the principal market (the user chose it). Do not discuss posting. Figures are decimal",
  "strings.",
  ...fairValueMeasurementTeaching("en"),
].join(" ");

/** The claim this result allows: the claim words for `result`. */
export function fairValueMeasurementClaimsInstruction(
  input: FairValueMeasurementInput,
  result: FairValueMeasurementContextResult,
) {
  const figures = fairValueMeasurementClaimFigures(result, input);
  return `Claims allowed for this result: ${fairValueMeasurementClaimText("en", result.claims, figures)}`;
}

/** FAMA-82 (D1321): the registry entry; one row; the whole-set rules are refused (as MA-37's). */
export const fairValueMeasurementScope = {
  accepts: acceptsFairValueMeasurement,
  read: readFairValueMeasurementContext,
  rows: () => 1,
  maxRows: 1,
  refusal: fairValueMeasurementRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "fairValueMeasurement" && !("status" in context.result)
      ? fairValueMeasurementClaimsInstruction(context.input, context.result)
      : "",
};
