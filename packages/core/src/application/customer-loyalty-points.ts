// FAMA-92 (D1347): the server side of FA-45 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `customerLoyaltyPointsClaims` in the contracts
// layer; the context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/customer-loyalty-points.ts) and the demo answer (infra
// demo-ai-customer-loyalty-points.ts) only read it, with the words of -claim-text.ts.
import type {
  CustomerLoyaltyPointsClaims,
  CustomerLoyaltyPointsFigures,
  CustomerLoyaltyPointsRatios,
} from "@erp/core/contracts/customer-loyalty-points";

export {
  type CustomerLoyaltyPointsClaimFigures,
  type CustomerLoyaltyPointsClaims,
  type CustomerLoyaltyPointsFigures,
  type CustomerLoyaltyPointsInput,
  type CustomerLoyaltyPointsInvalid,
  type CustomerLoyaltyPointsResult,
  calculateCustomerLoyaltyPoints,
  customerLoyaltyPointsClaimFigures,
  customerLoyaltyPointsClaimText,
  customerLoyaltyPointsClaimValues,
  customerLoyaltyPointsFactsText,
  customerLoyaltyPointsFieldIssues,
  customerLoyaltyPointsFields,
  customerLoyaltyPointsMethodText,
  customerLoyaltyPointsTeaching,
} from "@erp/core/contracts/customer-loyalty-points";
export { customerLoyaltyPointsInputSchema } from "@erp/core/contracts/customer-loyalty-points-schema";

/** The whitelist (D1347): exactly these ten keys; the eight inputs are only in `input`. */
export interface CustomerLoyaltyPointsContextResult {
  readonly pointsStandalonePrice: string;
  readonly standaloneTotal: string;
  readonly goodsAllocated: string;
  readonly pointsAllocated: string;
  readonly cumulativeRevenue: string;
  readonly currentRevenue: string;
  readonly contractLiability: string;
  readonly ratios: CustomerLoyaltyPointsRatios;
  readonly claims: CustomerLoyaltyPointsClaims;
}

/** The figures the model may see, in the whitelist's order. */
export function customerLoyaltyPointsContextResult(
  figures: CustomerLoyaltyPointsFigures,
): CustomerLoyaltyPointsContextResult {
  const { goods, points } = figures.ratios;
  const { allocation, redemption } = figures.claims;
  return {
    pointsStandalonePrice: figures.pointsStandalonePrice,
    standaloneTotal: figures.standaloneTotal,
    goodsAllocated: figures.goodsAllocated,
    pointsAllocated: figures.pointsAllocated,
    cumulativeRevenue: figures.cumulativeRevenue,
    currentRevenue: figures.currentRevenue,
    contractLiability: figures.contractLiability,
    ratios: { goods, points },
    claims: { allocation, redemption },
  };
}
