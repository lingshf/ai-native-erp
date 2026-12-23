import {
  calculateWorkingCapitalFinancing,
  type WorkingCapitalFinancingContextResult,
  type WorkingCapitalFinancingInput,
  type WorkingCapitalFinancingInvalid,
  workingCapitalFinancingClaimFigures,
  workingCapitalFinancingClaimText,
  workingCapitalFinancingContextResult,
  workingCapitalFinancingInputSchema,
  workingCapitalFinancingMethodText,
  workingCapitalFinancingTeaching,
} from "../working-capital-financing.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-91 `workingCapitalFinancing` (D1341): the only keys sent for this scope. The request's
 * input as it passed the strict schema and the whitelisted result the server recomputes from it
 * with the page's own function, its `claims` included; or the whole-set rule it breaks, which is
 * refused before the model is asked (as MA-41's).
 */
export interface WorkingCapitalFinancingContext {
  readonly scope: "workingCapitalFinancing";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: WorkingCapitalFinancingInput;
  readonly result: WorkingCapitalFinancingContextResult | WorkingCapitalFinancingInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function workingCapitalFinancingInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "workingCapitalFinancing") return undefined;
  const parsed = workingCapitalFinancingInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the six inputs, every field rule met; the whole-set rules are judged later. */
export function acceptsWorkingCapitalFinancing(request: AiInterpretRequest): boolean {
  return workingCapitalFinancingInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1341). */
export async function readWorkingCapitalFinancingContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<WorkingCapitalFinancingContext> {
  const input = workingCapitalFinancingInputOf(request);
  const calculated = input ? calculateWorkingCapitalFinancing(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("workingCapitalFinancing scope expected");
  return {
    scope: "workingCapitalFinancing",
    teaching: request.teaching,
    language: request.language,
    input,
    result:
      calculated.status === "invalid"
        ? calculated
        : workingCapitalFinancingContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function workingCapitalFinancingRefusal(context: AiInterpretContext) {
  if (context.scope !== "workingCapitalFinancing" || !("status" in context.result))
    return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `workingCapitalFinancingClaimsInstruction` the claims this result allows.
 */
export const workingCapitalFinancingInstructions = [
  "Interpret MA-42's working capital financing strategy in `context.result` for a manager, in",
  "plain text only. `input` holds long-term assets, permanent (stable) current assets, temporary",
  "(volatile) current assets at the peak, equity, long-term debt and spontaneous (operating)",
  "current liabilities. `result.longTermSources` = equity + long-term debt + spontaneous current",
  "liabilities. `result.trough` uses operating current assets = permanent current assets and",
  "`result.peak` adds the temporary ones; at each point `totalAssets` = long-term assets +",
  "operating current assets, `temporaryDebt` = the part of total assets beyond long-term sources",
  "and `idleFunds` = the part of long-term sources beyond total assets (at most one is nonzero),",
  "and `ratio`, the long-term funding ratio, = (long-term sources − long-term assets) ÷ operating",
  "current assets. Each ratio is rounded on its own from its exact value and the claims are",
  "judged on exact values, so a shown 1.00 may still be above or below 1.",
  "Answer in this order (D1341): the facts (the six inputs); the method sentence and the claims",
  "listed at the end of this instruction; then the principles. Say only those claims. Never",
  "discuss journal entries, cash discounts or effective rates, never guarantee anything and never",
  "recommend a strategy or call one optimal or best. Do not discuss posting. Figures are decimal",
  "strings.",
  ...workingCapitalFinancingTeaching("en"),
].join(" ");

/** The claims this result allows: the method and claim words, in order. */
export function workingCapitalFinancingClaimsInstruction(
  input: WorkingCapitalFinancingInput,
  result: WorkingCapitalFinancingContextResult,
) {
  const figures = workingCapitalFinancingClaimFigures(result, input);
  const text = [
    workingCapitalFinancingMethodText("en", figures),
    ...workingCapitalFinancingClaimText("en", result.claims, figures),
  ];
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-91 (D1341): the registry entry; one row; the whole-set rules are refused (as MA-41's). */
export const workingCapitalFinancingScope = {
  accepts: acceptsWorkingCapitalFinancing,
  read: readWorkingCapitalFinancingContext,
  rows: () => 1,
  maxRows: 1,
  refusal: workingCapitalFinancingRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "workingCapitalFinancing" && !("status" in context.result)
      ? workingCapitalFinancingClaimsInstruction(context.input, context.result)
      : "",
};
