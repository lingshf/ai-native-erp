import {
  calculateProjectSensitivity,
  type ProjectSensitivityContextResult,
  type ProjectSensitivityInput,
  type ProjectSensitivityInvalid,
  projectSensitivityClaimFigures,
  projectSensitivityClaimText,
  projectSensitivityContextResult,
  projectSensitivityInputSchema,
  projectSensitivityTeaching,
} from "../project-sensitivity.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-87 `projectSensitivity` (D1332): the only keys sent for this scope. The request's input as
 * it passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included; or the whole-set rule it breaks, which is refused
 * before the model is asked (as MA-39's).
 */
export interface ProjectSensitivityContext {
  readonly scope: "projectSensitivity";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: ProjectSensitivityInput;
  readonly result: ProjectSensitivityContextResult | ProjectSensitivityInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function projectSensitivityInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "projectSensitivity") return undefined;
  const parsed = projectSensitivityInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the eight inputs, every field rule met; the whole-set rules are judged later. */
export function acceptsProjectSensitivity(request: AiInterpretRequest): boolean {
  return projectSensitivityInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1332). */
export async function readProjectSensitivityContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<ProjectSensitivityContext> {
  const input = projectSensitivityInputOf(request);
  const calculated = input ? calculateProjectSensitivity(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("projectSensitivity scope expected");
  return {
    scope: "projectSensitivity",
    teaching: request.teaching,
    language: request.language,
    input,
    result:
      calculated.status === "invalid" ? calculated : projectSensitivityContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function projectSensitivityRefusal(context: AiInterpretContext) {
  if (context.scope !== "projectSensitivity" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `projectSensitivityClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const projectSensitivityInstructions = [
  "Interpret MA-40's investment project sensitivity analysis in `context.result` for a manager,",
  "in plain text only. `input.investment` is paid at year 0 and depreciated straight-line over",
  "`life` years with no salvage; `volume` units a year sell at `price` with `unitVariableCost`",
  "each and `fixedCost` of cash cost a year; `taxRate` and `discountRate` are percentages.",
  "`result.contributionMargin` is price − unit variable cost; `depreciation` is investment ÷",
  "life; `operatingCashFlow` is the level after-tax operating cash flow a year; `annuityFactor`",
  "has four places; `netPresentValue` is that flow × the factor − the investment. For each of",
  "`result.variables` (price, volume, unitVariableCost, fixedCost, investment), `breakEven` is",
  "the value that makes NPV 0 with the others unchanged (the max-min method), `change` the",
  "percentage from the input to it, `npvAtTenPercent` the NPV with that variable alone 10% higher",
  "and `coefficient` the % change in NPV ÷ 10%. Each is rounded on its own from exact values,",
  "and the claims are judged on the exact values, so a shown 10.00 may still be below 10. Answer",
  "in this order (D1332): the facts (the eight inputs); the method sentence, the price sentence",
  "and the claims listed at the end of this instruction; then the principles. Say only those",
  "claims. Never discuss scenarios, probabilities, simulation, expected values, standard",
  "deviations, real options or risk-adjusted rates, never say whether to invest and never advise",
  "what to do. Do not discuss posting. Figures are decimal strings.",
  ...projectSensitivityTeaching("en"),
].join(" ");

/** The claims this result allows: the method, price and claim words, in the answer's order. */
export function projectSensitivityClaimsInstruction(
  input: ProjectSensitivityInput,
  result: ProjectSensitivityContextResult,
) {
  const figures = projectSensitivityClaimFigures(result, input);
  const text = projectSensitivityClaimText("en", result.claims, figures);
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-87 (D1332): the registry entry; one row; the whole-set rules are refused (as MA-39's). */
export const projectSensitivityScope = {
  accepts: acceptsProjectSensitivity,
  read: readProjectSensitivityContext,
  rows: () => 1,
  maxRows: 1,
  refusal: projectSensitivityRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "projectSensitivity" && !("status" in context.result)
      ? projectSensitivityClaimsInstruction(context.input, context.result)
      : "",
};
