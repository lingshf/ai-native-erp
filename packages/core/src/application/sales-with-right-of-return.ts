// FAMA-94 (D1352): the server side of FA-46 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `salesWithRightOfReturnClaims` in the contracts
// layer; the context's `claims` is the calculation's own, and the Copilot instruction and the demo
// answer only read it, with the words of -claim-text.ts.
import type { SalesWithRightOfReturnFigures } from "@erp/core/contracts/sales-with-right-of-return";

export {
  type SalesWithRightOfReturnClaimFigures,
  type SalesWithRightOfReturnClaims,
  type SalesWithRightOfReturnFigures,
  type SalesWithRightOfReturnInput,
  type SalesWithRightOfReturnInvalid,
  type SalesWithRightOfReturnResult,
  calculateSalesWithRightOfReturn,
  salesWithRightOfReturnClaimFigures,
  salesWithRightOfReturnClaimText,
  salesWithRightOfReturnClaimValues,
  salesWithRightOfReturnFactsText,
  salesWithRightOfReturnFieldIssues,
  salesWithRightOfReturnFields,
  salesWithRightOfReturnMethodText,
  salesWithRightOfReturnTeaching,
  salesWithRightOfReturnTotalText,
} from "@erp/core/contracts/sales-with-right-of-return";
export { salesWithRightOfReturnInputSchema } from "@erp/core/contracts/sales-with-right-of-return-schema";

/** The whitelist's 16 figures, in the task book's order. */
const figureKeys = [
  "refundLiabilityAtSale",
  "returnAssetAtSale",
  "refundLiabilityChange",
  "returnAssetChange",
  "refundLiability",
  "returnAsset",
  "refundsPaid",
  "returnedGoodsCost",
  "refundLiabilityLeft",
  "returnAssetLeft",
  "revenueAtSale",
  "costAtSale",
  "revenueChange",
  "costChange",
  "cumulativeRevenue",
  "cumulativeCost",
] as const satisfies readonly (keyof SalesWithRightOfReturnFigures)[];

/** The whitelist (D1352): exactly these 17 keys; the six inputs are only in `input`. */
export type SalesWithRightOfReturnContextResult = Pick<
  SalesWithRightOfReturnFigures,
  (typeof figureKeys)[number] | "claims"
>;

/** The figures the model may see, in the whitelist's order. */
export function salesWithRightOfReturnContextResult(
  figures: SalesWithRightOfReturnFigures,
): SalesWithRightOfReturnContextResult {
  const { reestimate, settlement } = figures.claims;
  const values = Object.fromEntries(figureKeys.map((key) => [key, figures[key]]));
  return { ...values, claims: { reestimate, settlement } } as SalesWithRightOfReturnContextResult;
}
