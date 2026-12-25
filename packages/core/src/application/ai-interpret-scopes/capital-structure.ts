import {
  type CapitalStructureContextResult,
  type CapitalStructureInput,
  type CapitalStructureInvalid,
  calculateCapitalStructure,
  capitalStructureClaimFigures,
  capitalStructureClaimText,
  capitalStructureCloseText,
  capitalStructureContextResult,
  capitalStructureInputSchema,
  capitalStructureMethodText,
  capitalStructureTeaching,
  capitalStructureTiedPlans,
} from "../capital-structure.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-99 `capitalStructure` (D1365): the only keys sent for this scope. The request's input as
 * it passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included; or the first whole-set rule it breaks, which is
 * refused before the model is asked (as MA-45's).
 */
export interface CapitalStructureContext {
  readonly scope: "capitalStructure";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: CapitalStructureInput;
  readonly result: CapitalStructureContextResult | CapitalStructureInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function capitalStructureInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "capitalStructure") return undefined;
  const parsed = capitalStructureInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the thirteen inputs, every field rule met; the whole-set rules are judged later. */
export function acceptsCapitalStructure(request: AiInterpretRequest): boolean {
  return capitalStructureInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1365). */
export async function readCapitalStructureContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<CapitalStructureContext> {
  const input = capitalStructureInputOf(request);
  const calculated = input ? calculateCapitalStructure(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("capitalStructure scope expected");
  return {
    scope: "capitalStructure",
    teaching: request.teaching,
    language: request.language,
    input,
    result:
      calculated.status === "invalid" ? calculated : capitalStructureContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function capitalStructureRefusal(context: AiInterpretContext) {
  if (context.scope !== "capitalStructure" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `capitalStructureClaimsInstruction` the claims this result allows.
 */
export const capitalStructureInstructions = [
  "Interpret MA-46's capital structure decision in `context.result` for a manager, in plain text",
  "only. `input` holds EBIT, the tax rate T, the risk-free rate Rf and the market return Rm, and",
  "for plans 1 to 3 the market value of debt D, the pre-tax cost of debt Kd in percent and the",
  "beta the user entered. EBIT is constant forever and all earnings are paid out. For each plan,",
  "`costOfEquity` Ks = Rf + beta × (Rm − Rf), `equityValue` S = (EBIT − D × Kd) × (1 − T) ÷ Ks,",
  "`enterpriseValue` V = D + S and `weightedAverageCost` = Kd × (1 − T) × D ÷ V + Ks × S ÷ V, so",
  "each weighted average cost times V equals `afterTaxEbit` = EBIT × (1 − T). `leverageGain` is",
  "the highest enterprise value less the highest among the least-debt plans. Each value is",
  "rounded on its own from its exact value and the claims are judged on exact values, so values",
  "shown equal may still differ. Percentages are shown without the % sign.",
  "Answer in this order (D1365): the facts (EBIT, T, Rf, Rm and each plan's debt); the method",
  "sentence, the claims and the closing sentence listed at the end of this instruction; then the",
  "principles. Say only those claims. Never discuss journal entries, earnings per share or its",
  "indifference point, Modigliani-Miller or trade-off theories, bankruptcy costs, growth or book",
  "values, never guarantee anything and never recommend beyond the claims. Do not discuss",
  "posting. Figures are decimal strings.",
  ...capitalStructureTeaching("en"),
].join(" ");

/** The claims this result allows: the method, claim and closing words, in order. */
export function capitalStructureClaimsInstruction(
  input: CapitalStructureInput,
  result: CapitalStructureContextResult,
) {
  const figures = capitalStructureClaimFigures(result, input);
  const text = [
    capitalStructureMethodText("en", figures),
    ...capitalStructureClaimText("en", result.claims, figures, capitalStructureTiedPlans(input)),
    capitalStructureCloseText("en", figures),
  ];
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-99 (D1365): the registry entry; one row; the whole-set rules are refused (as MA-45's). */
export const capitalStructureScope = {
  accepts: acceptsCapitalStructure,
  read: readCapitalStructureContext,
  rows: () => 1,
  maxRows: 1,
  refusal: capitalStructureRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "capitalStructure" && !("status" in context.result)
      ? capitalStructureClaimsInstruction(context.input, context.result)
      : "",
};
