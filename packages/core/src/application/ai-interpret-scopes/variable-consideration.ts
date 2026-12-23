import {
  calculateVariableConsideration,
  type VariableConsiderationContextResult,
  type VariableConsiderationInput,
  type VariableConsiderationInvalid,
  variableConsiderationClaimFiguresOf,
  variableConsiderationClaimText,
  variableConsiderationContextResult,
  variableConsiderationInputSchema,
  variableConsiderationTeaching,
} from "../variable-consideration.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-90 `variableConsideration` (D1340): the only keys sent for this scope. The request's input
 * as it passed the strict schema and the whitelisted result the server recomputes from it with
 * the page's own function, its `claims` included (eight keys); or the whole-set rule it breaks,
 * which is refused before the model is asked (as FA-43's).
 */
export interface VariableConsiderationContext {
  readonly scope: "variableConsideration";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: VariableConsiderationInput;
  readonly result: VariableConsiderationContextResult | VariableConsiderationInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function variableConsiderationInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "variableConsideration") return undefined;
  const parsed = variableConsiderationInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the nine inputs, every field rule met; the whole-set rules are judged later. */
export function acceptsVariableConsideration(request: AiInterpretRequest): boolean {
  return variableConsiderationInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1340). */
export async function readVariableConsiderationContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<VariableConsiderationContext> {
  const input = variableConsiderationInputOf(request);
  const calculated = input ? calculateVariableConsideration(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("variableConsideration scope expected");
  return {
    scope: "variableConsideration",
    teaching: request.teaching,
    language: request.language,
    input,
    result:
      calculated.status === "invalid" ? calculated : variableConsiderationContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function variableConsiderationRefusal(context: AiInterpretContext) {
  if (context.scope !== "variableConsideration" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `variableConsiderationClaimsInstruction` the claims this result allows (rules 23, 27).
 */
export const variableConsiderationInstructions = [
  "Interpret FA-44's variable consideration in `context.result` for an accountant, in plain",
  "text only. `input.fixedConsideration` is the contract's fixed amount; three possible outcomes",
  "of the variable amount each have an amount (`amount1`–`amount3`) and a probability in percent",
  "(`probability1`–`probability3`, adding up to 100); `input.method` is the user's choice of",
  'estimate ("expectedValue" or "mostLikely"); `constraintAmount` is the limit the user set for',
  "the amount highly probable not to reverse. `result.weighted` is each outcome's amount × its",
  "probability; `expectedValue` is their exact sum; `mostLikely` is the amount of the outcome",
  "with the largest probability; `estimate` is the chosen method's; `included` is the part of",
  "it within the limit, entering the transaction price, `constrained` the part left out, and",
  "`transactionPrice` the fixed consideration plus `included`. Answer in this order (D1340): the",
  "facts (the nine inputs); the expected value, the most likely amount and the estimate; the",
  "claims listed at the end of this instruction; then the principles. Say only those claims.",
  "Never choose a method for the user or judge the limit, never discuss stand-alone selling",
  "prices, allocation, the measure of satisfaction or the timing of revenue, and give no advice",
  "or assurance. Do not discuss posting. Figures are decimal strings.",
  ...variableConsiderationTeaching("en"),
].join(" ");

/** The claims this result allows: the claim words for `result` and the figures they quote. */
export function variableConsiderationClaimsInstruction(context: VariableConsiderationContext) {
  if ("status" in context.result) return "";
  const { input, result } = context;
  const figures = variableConsiderationClaimFiguresOf(input);
  const sentences = variableConsiderationClaimText("en", result.claims, figures);
  return `Claims allowed for this result: ${sentences.join(" ")}`;
}

/** FAMA-90 (D1340): the registry entry; one row; the whole-set rules are refused (as FA-43's). */
export const variableConsiderationScope = {
  accepts: acceptsVariableConsideration,
  read: readVariableConsiderationContext,
  rows: () => 1,
  maxRows: 1,
  refusal: variableConsiderationRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "variableConsideration"
      ? variableConsiderationClaimsInstruction(context)
      : "",
};
