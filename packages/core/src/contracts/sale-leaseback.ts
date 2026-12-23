import {
  type SaleLeasebackFigures,
  type SaleLeasebackInvalid,
  saleLeasebackFigures,
  saleLeasebackRuleCodes,
} from "./sale-leaseback-calc.ts";
import {
  type SaleLeasebackFieldIssue,
  type SaleLeasebackInput,
  saleLeasebackFieldIssues,
  saleLeasebackUnits,
} from "./sale-leaseback-fields.ts";

// FAMA-88 (D1336): FA-43's sale and leaseback for the seller-lessee: whether the transfer is a
// sale (the user's choice), and for a sale the lease's present value, the off-market adjustment,
// the right-of-use asset, the gain recognised and retained and the journal; without a sale the
// asset stays and the price is a financial liability. A subpath export of its own (D814): the page
// calculates in the browser and the `saleLeaseback` interpret scope recomputes on the server with
// the same code. The field rules are -fields.ts, the wire schema -schema.ts, the calculation and
// whole-set rules -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range; the whole-set rules are not judged. */
export interface SaleLeasebackFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly SaleLeasebackFieldIssue[];
}
export type SaleLeasebackResult =
  | SaleLeasebackFigures
  | SaleLeasebackInvalid
  | SaleLeasebackFieldProblems;

/** FA-43's figures and claims; or the first whole-set rule broken; or the field problems. */
export function calculateSaleLeaseback(input: SaleLeasebackInput): SaleLeasebackResult {
  const issues = saleLeasebackFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = saleLeasebackUnits(input);
  const codes = saleLeasebackRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return saleLeasebackFigures(units);
}

export type {
  SaleLeasebackFigures,
  SaleLeasebackInvalid,
  SaleLeasebackNotSaleFigures,
  SaleLeasebackRuleCode,
  SaleLeasebackSaleFigures,
} from "./sale-leaseback-calc.ts";
export {
  type ClaimLanguage,
  type SaleLeasebackClaimFigures,
  type SaleLeasebackClaimSource,
  saleLeasebackClaimFigures,
  saleLeasebackClaimText,
  saleLeasebackTeaching,
} from "./sale-leaseback-claim-text.ts";
export {
  type SaleLeasebackClaims,
  type SaleLeasebackGainShare,
  type SaleLeasebackPricing,
  saleLeasebackClaimValues,
} from "./sale-leaseback-claims.ts";
export {
  SALE_LEASEBACK_DEFAULT_TRANSFER,
  SALE_LEASEBACK_MAX_AMOUNT,
  SALE_LEASEBACK_MAX_RATE,
  SALE_LEASEBACK_MAX_TERM,
  SALE_LEASEBACK_MAX_TEXT,
  type SaleLeasebackField,
  type SaleLeasebackFieldCode,
  type SaleLeasebackFieldIssue,
  type SaleLeasebackInput,
  type SaleLeasebackNumberField,
  type SaleLeasebackTransfer,
  saleLeasebackFieldIssue,
  saleLeasebackFieldIssues,
  saleLeasebackFieldRange,
  saleLeasebackFieldText,
  saleLeasebackFields,
  saleLeasebackNumberFields,
  saleLeasebackText,
  saleLeasebackTransfers,
} from "./sale-leaseback-fields.ts";
