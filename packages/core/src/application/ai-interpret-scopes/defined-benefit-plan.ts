import {
  calculateDefinedBenefitPlan,
  type DefinedBenefitPlanContextResult,
  type DefinedBenefitPlanInput,
  type DefinedBenefitPlanInvalid,
  definedBenefitPlanClaimFigures,
  definedBenefitPlanClaimText,
  definedBenefitPlanContextResult,
  definedBenefitPlanInputSchema,
  definedBenefitPlanTeaching,
} from "../defined-benefit-plan.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-84 `definedBenefitPlan` (D1326): the only keys sent for this scope. The request's input as
 * it passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included; or the whole-set rule it breaks, which is refused
 * before the model is asked (as FA-40's).
 */
export interface DefinedBenefitPlanContext {
  readonly scope: "definedBenefitPlan";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: DefinedBenefitPlanInput;
  readonly result: DefinedBenefitPlanContextResult | DefinedBenefitPlanInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function definedBenefitPlanInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "definedBenefitPlan") return undefined;
  const parsed = definedBenefitPlanInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the eight inputs, every field rule met; the whole-set rules are judged later. */
export function acceptsDefinedBenefitPlan(request: AiInterpretRequest): boolean {
  return definedBenefitPlanInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1326). */
export async function readDefinedBenefitPlanContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<DefinedBenefitPlanContext> {
  const input = definedBenefitPlanInputOf(request);
  const calculated = input ? calculateDefinedBenefitPlan(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("definedBenefitPlan scope expected");
  return {
    scope: "definedBenefitPlan",
    teaching: request.teaching,
    language: request.language,
    input,
    result:
      calculated.status === "invalid" ? calculated : definedBenefitPlanContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function definedBenefitPlanRefusal(context: AiInterpretContext) {
  if (context.scope !== "definedBenefitPlan" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `definedBenefitPlanClaimsInstruction` the claim this result allows (rules 23, 27).
 */
export const definedBenefitPlanInstructions = [
  "Interpret FA-41's defined benefit plan for one period in `context.result` for an accountant,",
  "in plain text only. `input.openingObligation` and `closingObligation` are the present value",
  "of the defined benefit obligation at the start and end (the closing one is actuarial);",
  "`openingAssets` and `closingAssets` are the fair value of plan assets; `discountRate` is a",
  "percentage; `currentServiceCost`, `contributions` and `benefitsPaid` happen in the period.",
  "`result.interestCost` and `interestIncome` are the opening obligation and opening assets",
  "times the discount rate; `netInterest` is their difference; `profitOrLoss` is service cost",
  "plus net interest. `actuarialLoss` is the closing obligation less `expectedObligation` (a",
  "gain is negative); `returnExcludingInterest` is the closing assets less `expectedAssets` (a",
  "shortfall is negative); `otherComprehensiveIncome` is their remeasurement (a gain is",
  "positive), never reclassified to profit or loss; `openingNetLiability` and",
  "`closingNetLiability` are the obligation less plan assets. Answer in this order (D1326): the",
  "facts (the eight inputs); profit or loss with service cost, net interest, interest cost and",
  "interest income, and the closing net liability; the claim listed at the end of this",
  "instruction; then the principles. Say only that claim and quote amounts without a minus",
  "sign. Never discuss defined contribution plans, the asset ceiling or a net asset, past",
  "service cost, plan amendments, curtailments or settlements, whether actuarial assumptions",
  "(mortality, turnover or salary growth) are reasonable, which bond yield sets the discount",
  "rate, journal entries or posting, tax effects, or advice on contributions or plan design.",
  "Figures are decimal strings.",
  ...definedBenefitPlanTeaching("en"),
].join(" ");

/** The claim this result allows: the claim words for `result`. */
export function definedBenefitPlanClaimsInstruction(result: DefinedBenefitPlanContextResult) {
  const figures = definedBenefitPlanClaimFigures(result);
  return `Claims allowed for this result: ${definedBenefitPlanClaimText("en", result.claims, figures)}`;
}

/** FAMA-84 (D1326): the registry entry; one row; the whole-set rules are refused (as FA-40's). */
export const definedBenefitPlanScope = {
  accepts: acceptsDefinedBenefitPlan,
  read: readDefinedBenefitPlanContext,
  rows: () => 1,
  maxRows: 1,
  refusal: definedBenefitPlanRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "definedBenefitPlan" && !("status" in context.result)
      ? definedBenefitPlanClaimsInstruction(context.result)
      : "",
};
