import {
  calculateUnequalLifeProjects,
  type UnequalLifeProjectsContextResult,
  type UnequalLifeProjectsInput,
  type UnequalLifeProjectsInvalid,
  unequalLifeProjectsClaimFigures,
  unequalLifeProjectsClaimText,
  unequalLifeProjectsCloseText,
  unequalLifeProjectsContextResult,
  unequalLifeProjectsInputSchema,
  unequalLifeProjectsMethodText,
  unequalLifeProjectsTeaching,
} from "../unequal-life-projects.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-97 `unequalLifeProjects` (D1362): the only keys sent for this scope. The request's input
 * as it passed the strict schema and the whitelisted result the server recomputes from it with
 * the page's own function, its `claims` included; or the whole-set rule it breaks, which is
 * refused before the model is asked (as MA-44's).
 */
export interface UnequalLifeProjectsContext {
  readonly scope: "unequalLifeProjects";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: UnequalLifeProjectsInput;
  readonly result: UnequalLifeProjectsContextResult | UnequalLifeProjectsInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function unequalLifeProjectsInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "unequalLifeProjects") return undefined;
  const parsed = unequalLifeProjectsInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the seven inputs, every field rule met; the whole-set rule is judged later. */
export function acceptsUnequalLifeProjects(request: AiInterpretRequest): boolean {
  return unequalLifeProjectsInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1362). */
export async function readUnequalLifeProjectsContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<UnequalLifeProjectsContext> {
  const input = unequalLifeProjectsInputOf(request);
  const calculated = input ? calculateUnequalLifeProjects(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("unequalLifeProjects scope expected");
  return {
    scope: "unequalLifeProjects",
    teaching: request.teaching,
    language: request.language,
    input,
    result:
      calculated.status === "invalid" ? calculated : unequalLifeProjectsContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function unequalLifeProjectsRefusal(context: AiInterpretContext) {
  if (context.scope !== "unequalLifeProjects" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `unequalLifeProjectsClaimsInstruction` the claims this result allows.
 */
export const unequalLifeProjectsInstructions = [
  "Interpret MA-45's two mutually exclusive projects with unequal lives in `context.result` for",
  "a manager, in plain text only. `input` holds, for projects A and B, the investment, the equal",
  "annual cash flow and the life in whole years, and the cost of capital r in percent.",
  "For each project, `annuityFactor` f(n) = (1 − (1 + r)^−n) ÷ r, `netPresentValue` = annual",
  "cash flow × f(n) − investment, `equivalentAnnuity` = net present value ÷ f(n);",
  "`commonLife` is the least common multiple of the two lives, `timesInvested` = common life ÷",
  "life, and `commonPeriodValue` is the net present value of investing the project that many",
  "times in a row. Each value is rounded on its own from its exact value and the claims are",
  "judged on exact values, so annuities shown equal may still differ and a net present value",
  "may show 0.00.",
  "Answer in this order (D1362): the facts (the seven inputs); the method sentence, the claims",
  "and the closing sentence listed at the end of this instruction; then the principles. Say only",
  "those claims. Never discuss journal entries, internal rates of return, payback periods,",
  "profitability indexes, sensitivity or inflation, never guarantee anything and never recommend",
  "beyond the claims. Do not discuss posting. Figures are decimal strings.",
  ...unequalLifeProjectsTeaching("en"),
].join(" ");

/** The claims this result allows: the method, claim and closing words, in order. */
export function unequalLifeProjectsClaimsInstruction(
  input: UnequalLifeProjectsInput,
  result: UnequalLifeProjectsContextResult,
) {
  const figures = unequalLifeProjectsClaimFigures(result, input);
  const text = [
    unequalLifeProjectsMethodText("en", figures),
    ...unequalLifeProjectsClaimText("en", result.claims, figures),
    unequalLifeProjectsCloseText("en", figures),
  ];
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-97 (D1362): the registry entry; one row; the whole-set rule is refused (as MA-44's). */
export const unequalLifeProjectsScope = {
  accepts: acceptsUnequalLifeProjects,
  read: readUnequalLifeProjectsContext,
  rows: () => 1,
  maxRows: 1,
  refusal: unequalLifeProjectsRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "unequalLifeProjects" && !("status" in context.result)
      ? unequalLifeProjectsClaimsInstruction(context.input, context.result)
      : "",
};
