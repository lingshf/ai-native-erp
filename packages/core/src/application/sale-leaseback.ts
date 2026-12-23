// FAMA-88 (D1336): the server side of FA-43 uses the browser's calculation unchanged. Its claims
// are decided once, inside the calculation, by `saleLeasebackClaims` in the contracts layer; the
// context's `claims` is the calculation's own, and the Copilot instruction
// (ai-interpret-scopes/sale-leaseback.ts) and the demo answer (infra demo-ai-sale-leaseback.ts)
// only read it, with the words of -claim-text.ts.
import type {
  SaleLeasebackClaims,
  SaleLeasebackFigures,
  SaleLeasebackNotSaleFigures,
  SaleLeasebackSaleFigures,
} from "@erp/core/contracts/sale-leaseback";

export {
  calculateSaleLeaseback,
  type SaleLeasebackClaimFigures,
  type SaleLeasebackClaims,
  type SaleLeasebackFigures,
  type SaleLeasebackInput,
  type SaleLeasebackInvalid,
  type SaleLeasebackResult,
  saleLeasebackClaimFigures,
  saleLeasebackClaimText,
  saleLeasebackClaimValues,
  saleLeasebackFieldIssues,
  saleLeasebackFieldText,
  saleLeasebackTeaching,
} from "@erp/core/contracts/sale-leaseback";
export { saleLeasebackInputSchema } from "@erp/core/contracts/sale-leaseback-schema";

/** A sale's whitelist (D1336): exactly the eleven figures and the two claims. */
export type SaleLeasebackSaleContextResult = Omit<SaleLeasebackSaleFigures, "status" | "transfer">;
/** Without a sale: exactly the financial liability, the entry's total and the two claims. */
export type SaleLeasebackNotSaleContextResult = Omit<
  SaleLeasebackNotSaleFigures,
  "status" | "transfer"
>;
/** The whitelist by branch; neither carries `status` or `transfer` (the input says which). */
export type SaleLeasebackContextResult =
  | SaleLeasebackSaleContextResult
  | SaleLeasebackNotSaleContextResult;

/** The figures the model may see, in the whitelist's order: twelve keys for a sale, else three. */
export function saleLeasebackContextResult(
  figures: SaleLeasebackFigures,
): SaleLeasebackContextResult {
  const claims: SaleLeasebackClaims = {
    pricing: figures.claims.pricing,
    gainShare: figures.claims.gainShare,
  };
  if (figures.transfer === "notSale")
    return {
      financialLiability: figures.financialLiability,
      entryTotal: figures.entryTotal,
      claims,
    };
  return {
    annuityFactor: figures.annuityFactor,
    presentValue: figures.presentValue,
    offMarketAmount: figures.offMarketAmount,
    marketValue: figures.marketValue,
    rightOfUseAsset: figures.rightOfUseAsset,
    totalGain: figures.totalGain,
    recognisedGain: figures.recognisedGain,
    retainedGain: figures.retainedGain,
    leaseLiability: figures.leaseLiability,
    extraFinancing: figures.extraFinancing,
    entryTotal: figures.entryTotal,
    claims,
  };
}
