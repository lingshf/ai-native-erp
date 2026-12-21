// FAMA-77 (D1311): the server side of MA-34 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `leaseOrBuyClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/lease-or-buy.ts) and the demo answer (infra demo-ai-lease-or-buy.ts) only
// read it, with the words of -claim-text.ts.
import type { LeaseOrBuyClaims, LeaseOrBuyFigures } from "@erp/core/contracts/lease-or-buy";

export {
  calculateLeaseOrBuy,
  type LeaseOrBuyClaims,
  type LeaseOrBuyFieldProblems,
  type LeaseOrBuyFigures,
  type LeaseOrBuyInput,
  type LeaseOrBuyInvalid,
  type LeaseOrBuyResult,
  leaseOrBuyClaimFigures,
  leaseOrBuyClaimText,
  leaseOrBuyClaimValues,
  leaseOrBuyFieldIssues,
  leaseOrBuyFieldText,
  leaseOrBuyTeaching,
} from "@erp/core/contracts/lease-or-buy";
export { leaseOrBuyInputSchema } from "@erp/core/contracts/lease-or-buy-schema";

/** The whitelist (D1311): exactly sixteen keys, the claims exactly two; no status. */
export interface LeaseOrBuyContextResult {
  readonly afterTaxBorrowingRate: string;
  readonly annuityFactor: string;
  readonly discountFactor: string;
  readonly annualDepreciation: string;
  readonly depreciationTaxShield: string;
  readonly pvTaxShields: string;
  readonly bookValueAtEnd: string;
  readonly disposalGain: string;
  readonly gainTax: string;
  readonly afterTaxResidual: string;
  readonly pvResidual: string;
  readonly netCostOfBuying: string;
  readonly afterTaxRent: string;
  readonly pvAfterTaxRent: string;
  readonly netAdvantageOfLeasing: string;
  readonly claims: LeaseOrBuyClaims;
}

/** The figures the model may see, in the whitelist's order; the eight inputs stay in `input`. */
export function leaseOrBuyContextResult(figures: LeaseOrBuyFigures): LeaseOrBuyContextResult {
  const { claims } = figures;
  return {
    afterTaxBorrowingRate: figures.afterTaxBorrowingRate,
    annuityFactor: figures.annuityFactor,
    discountFactor: figures.discountFactor,
    annualDepreciation: figures.annualDepreciation,
    depreciationTaxShield: figures.depreciationTaxShield,
    pvTaxShields: figures.pvTaxShields,
    bookValueAtEnd: figures.bookValueAtEnd,
    disposalGain: figures.disposalGain,
    gainTax: figures.gainTax,
    afterTaxResidual: figures.afterTaxResidual,
    pvResidual: figures.pvResidual,
    netCostOfBuying: figures.netCostOfBuying,
    afterTaxRent: figures.afterTaxRent,
    pvAfterTaxRent: figures.pvAfterTaxRent,
    netAdvantageOfLeasing: figures.netAdvantageOfLeasing,
    claims: { decision: claims.decision, residualTax: claims.residualTax },
  };
}
