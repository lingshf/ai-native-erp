import {
  calculateProvision,
  type ProvisionClaims,
  type ProvisionContextResult,
  type ProvisionInput,
  provisionContextResult,
  provisionInputSchema,
  provisionsClaimSentences,
  provisionsClaims,
} from "../provisions.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-48 `provisions` (D1141 ④): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the result the server recomputes from it with the page's own
 * function. Outcome rows have no names; no company name or code, balance, voucher, ledger or
 * sample id.
 */
export interface ProvisionsContext {
  readonly scope: "provisions";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: ProvisionInput;
  readonly result: ProvisionContextResult;
}

/** The input and its figures when the shape and every field pass and no outcomes tie. */
function provisionsOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "provisions") return undefined;
  const parsed = provisionInputSchema.safeParse(scope.input);
  if (!parsed.success) return undefined;
  const calculated = calculateProvision(parsed.data);
  return calculated.status === "calculated" ? { input: parsed.data, calculated } : undefined;
}

/** One mode's keys, 1–5 outcomes adding up to 100 or an ordered range, a unique most likely one. */
export function acceptsProvisions(request: AiInterpretRequest): boolean {
  return provisionsOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers and their calculation. */
export async function readProvisionsContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<ProvisionsContext> {
  const found = provisionsOf(request);
  if (!found) throw new TypeError("provisions scope expected");
  return {
    scope: "provisions",
    teaching: request.teaching,
    language: request.language,
    input: found.input,
    result: provisionContextResult(found.calculated),
  };
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `provisionsClaimsInstruction` the claims this result allows (S60 rules 23 and 27).
 */
export const provisionsInstructions = [
  "Interpret FA-24's provision or contingent liability in `context.result` for an accountant, in",
  "plain text only. The present obligation from a past event and a reliable estimate are taught",
  "as given; only the likelihood of an outflow, `input.likelihood` percent, decides the tier.",
  "`bestEstimate` is the best estimate E, computed for every tier; `carrying` (the carrying",
  "amount C), `firstYearInterest` (the first year's unwinding) and `reimbursementAsset` (the",
  "separate asset A) are 0 and not applicable outside the recognised tier. Answer in this order:",
  "the tier and why, the",
  "basis and amount of E, discounting and first-year interest, then the reimbursement. Say only",
  "the claims listed at the end of this instruction about the tier, the basis, discounting and",
  "the reimbursement. Never say a contingent liability is put on the balance sheet, that the",
  "reimbursement is deducted from the provision, that the outcome probabilities decide the",
  "tier, or that the likelihood equals the probabilities of the non-zero outcomes. Do not",
  "discuss onerous contracts, restructuring, tax, contingent assets or posting. Amounts are",
  "decimal strings.",
].join(" ");

/** The instruction's last sentence: the claims this result allows. */
export const provisionsClaimsInstruction = (claims: ProvisionClaims): string =>
  `Claims allowed for this result: ${provisionsClaimSentences(claims).join(" ")}`;

/** FAMA-48 (D1141): the registry entry; one row; there is no refusal, only field problems. */
export const provisionsScope = {
  accepts: acceptsProvisions,
  read: readProvisionsContext,
  rows: () => 1,
  maxRows: 1,
  refusal: () => undefined,
  claims: (context: AiInterpretContext) =>
    context.scope === "provisions"
      ? provisionsClaimsInstruction(provisionsClaims(context.input, context.result))
      : "",
};
