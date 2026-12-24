import {
  type ContractCostsContextResult,
  type ContractCostsInput,
  type ContractCostsInvalid,
  calculateContractCosts,
  contractCostsClaimFigures,
  contractCostsClaimText,
  contractCostsContextResult,
  contractCostsInputSchema,
  contractCostsMethodText,
  contractCostsTeaching,
  contractCostsTotalText,
} from "../contract-costs.ts";
import type { AiInterpretContext, AiInterpretRequest } from "./index.ts";

/**
 * FAMA-96 `contractCosts` (D1361): the only keys sent for this scope. The request's input as it
 * passed the strict schema and the whitelisted result the server recomputes from it with the
 * page's own function, its `claims` included (19 keys); or the whole-set rule it breaks, which
 * is refused before the model is asked (as FA-46's).
 */
export interface ContractCostsContext {
  readonly scope: "contractCosts";
  readonly teaching: boolean;
  readonly language: "zh" | "en";
  readonly input: ContractCostsInput;
  readonly result: ContractCostsContextResult | ContractCostsInvalid;
}

/** The input when it passes the strict schema and the field rules, or undefined. */
function contractCostsInputOf({ scope }: AiInterpretRequest) {
  if (scope.kind !== "contractCosts") return undefined;
  const parsed = contractCostsInputSchema.safeParse(scope.input);
  return parsed.success ? parsed.data : undefined;
}

/** Exactly the eight inputs, every field rule met; the whole-set rule is judged later. */
export function acceptsContractCosts(request: AiInterpretRequest): boolean {
  return contractCostsInputOf(request) !== undefined;
}

/** Nothing is read: the context is the request's own numbers, calculated here once (D1361). */
export async function readContractCostsContext(
  _repo: unknown,
  request: AiInterpretRequest,
): Promise<ContractCostsContext> {
  const input = contractCostsInputOf(request);
  const calculated = input ? calculateContractCosts(input) : undefined;
  if (!input || !calculated || calculated.status === "fieldIssues")
    throw new TypeError("contractCosts scope expected");
  return {
    scope: "contractCosts",
    teaching: request.teaching,
    language: request.language,
    input,
    result: calculated.status === "invalid" ? calculated : contractCostsContextResult(calculated),
  };
}

/** The whole-set rule's issue, which the model must not be asked about; undefined otherwise. */
export function contractCostsRefusal(context: AiInterpretContext) {
  if (context.scope !== "contractCosts" || !("status" in context.result)) return undefined;
  return context.result.issues.map(({ path, code }) => ({ path: [...path], code }));
}

/**
 * What the model is told about this scope whatever the numbers; ai-interpret.ts adds the shared
 * rules, and `contractCostsClaimsInstruction` the claims this result allows.
 */
export const contractCostsInstructions = [
  "Interpret FA-47's costs of obtaining and fulfilling a contract in `context.result` for an",
  "accountant, in plain text only. The user has already sorted the costs, excluding sales tax:",
  "`input.incrementalCost` would not have been incurred without the contract and",
  "`otherAcquisitionCost` would have been; `qualifyingFulfilmentCost` meets the three conditions",
  "for an asset and `otherFulfilmentCost` does not. Both assets are amortised straight-line over",
  "`amortisationMonths`, of which `elapsedMonths` have passed; `remainingConsideration` is still",
  "to be received and `costsToCome` will still be incurred. With 12 months or less the",
  "incremental cost is expensed as incurred. `result.carryingTotal` is both carrying amounts",
  "before impairment; `difference` = consideration left less costs to come (it may be negative);",
  "`impairmentLoss` = the carrying total above the difference, never below 0 nor above the total,",
  "and `carryingAfter` what is left. Each figure is rounded on its own from its exact value, so",
  "shown rows may differ from their totals by 0.01. Answer in this order (D1361): the facts (the",
  "eight inputs); the method sentence and the claims listed at the end of this instruction; the",
  "carrying amount after impairment; then the principles. Say only those claims. Never judge how",
  "the costs were sorted or estimated, never discuss journal entries, variable consideration,",
  "refunds, loyalty points, provisions, sales tax, bad debts or inventories, and give no advice",
  "or assurance. Do not discuss posting. Figures are decimal strings.",
  ...contractCostsTeaching("en"),
].join(" ");

/** The claims this result allows: the method, claim and total words, in order. */
export function contractCostsClaimsInstruction(
  input: ContractCostsInput,
  result: ContractCostsContextResult,
) {
  const figures = contractCostsClaimFigures(result, input);
  const text = [
    contractCostsMethodText("en", figures),
    ...contractCostsClaimText("en", result.claims, figures),
    contractCostsTotalText("en", figures),
  ];
  return `Claims allowed for this result: ${text.join(" ")}`;
}

/** FAMA-96 (D1361): the registry entry; one row; the whole-set rule is refused (as FA-46's). */
export const contractCostsScope = {
  accepts: acceptsContractCosts,
  read: readContractCostsContext,
  rows: () => 1,
  maxRows: 1,
  refusal: contractCostsRefusal,
  claims: (context: AiInterpretContext) =>
    context.scope === "contractCosts" && !("status" in context.result)
      ? contractCostsClaimsInstruction(context.input, context.result)
      : "",
};
