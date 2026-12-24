// FAMA-96 (D1361): the server side of FA-47 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `contractCostsClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction and the demo answer
// only read it, with the words of -claim-text.ts.
import type { ContractCostsFigures } from "@erp/core/contracts/contract-costs";

export {
  type ContractCostsClaimFigures,
  type ContractCostsClaims,
  type ContractCostsFigures,
  type ContractCostsInput,
  type ContractCostsInvalid,
  type ContractCostsResult,
  calculateContractCosts,
  contractCostsClaimFigures,
  contractCostsClaimText,
  contractCostsClaimValues,
  contractCostsFactsText,
  contractCostsFieldIssues,
  contractCostsFields,
  contractCostsMethodText,
  contractCostsTeaching,
  contractCostsTotalText,
} from "@erp/core/contracts/contract-costs";
export { contractCostsInputSchema } from "@erp/core/contracts/contract-costs-schema";

/** The whitelist's 18 figures, in the task book's order. */
const figureKeys = [
  "costsIncurredToObtain",
  "costsIncurredToFulfil",
  "expensedToObtain",
  "expensedToFulfil",
  "assetToObtain",
  "assetToFulfil",
  "monthlyToObtain",
  "monthlyToFulfil",
  "amortisedToObtain",
  "amortisedToFulfil",
  "carryingToObtain",
  "carryingToFulfil",
  "carryingTotal",
  "considerationLeft",
  "costsToComeShown",
  "difference",
  "impairmentLoss",
  "carryingAfter",
] as const satisfies readonly (keyof ContractCostsFigures)[];

/** The whitelist (D1361): exactly these 19 keys; the eight inputs are only in `input`. */
export type ContractCostsContextResult = Pick<
  ContractCostsFigures,
  (typeof figureKeys)[number] | "claims"
>;

/** The figures the model may see, in the whitelist's order. */
export function contractCostsContextResult(
  figures: ContractCostsFigures,
): ContractCostsContextResult {
  const { expedient, impairment } = figures.claims;
  const values = Object.fromEntries(figureKeys.map((key) => [key, figures[key]]));
  return { ...values, claims: { expedient, impairment } } as ContractCostsContextResult;
}
