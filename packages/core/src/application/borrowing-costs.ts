// FAMA-50 (D1149): the server side of FA-25 uses the browser's calculation unchanged. Its claims are
// decided once, inside the calculation, by `borrowingCostsClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/borrowing-costs.ts) and the demo answer (infra demo-ai-borrowing-costs.ts)
// only read it, with the words of borrowing-costs-claim-text.ts.
import type { BorrowingCostsFigures } from "@erp/core/contracts/borrowing-costs";

export {
  type BorrowingCostsClaims,
  type BorrowingCostsFigures,
  type BorrowingCostsInput,
  type BorrowingCostsResult,
  borrowingCostsClaimText,
  borrowingCostsClaimValues,
  borrowingCostsFieldIssues,
  calculateBorrowingCosts,
} from "@erp/core/contracts/borrowing-costs";
export { borrowingCostsInputSchema } from "@erp/core/contracts/borrowing-costs-schema";

/** The whitelist (D1149 ④): no `status`, Ic or suspended months (page-only rows). */
export type BorrowingCostsContextResult = Pick<
  BorrowingCostsFigures,
  | "capitalisedMonths"
  | "claims"
  | "specificInterest"
  | "specificCapitalised"
  | "specificExpensed"
  | "idleIncome"
  | "generalInterest"
  | "capitalisationRate"
  | "weightedExcess"
  | "generalCapitalised"
  | "generalExpensed"
  | "totalCapitalised"
  | "totalExpensed"
>;

/** The figures the model may see, in the whitelist's order. */
export function borrowingCostsContextResult(
  figures: BorrowingCostsFigures,
): BorrowingCostsContextResult {
  return {
    capitalisedMonths: figures.capitalisedMonths,
    claims: figures.claims,
    specificInterest: figures.specificInterest,
    specificCapitalised: figures.specificCapitalised,
    specificExpensed: figures.specificExpensed,
    idleIncome: figures.idleIncome,
    generalInterest: figures.generalInterest,
    capitalisationRate: figures.capitalisationRate,
    weightedExcess: figures.weightedExcess,
    generalCapitalised: figures.generalCapitalised,
    generalExpensed: figures.generalExpensed,
    totalCapitalised: figures.totalCapitalised,
    totalExpensed: figures.totalExpensed,
  };
}
