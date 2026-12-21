import {
  type LeaseOrBuyFigures,
  type LeaseOrBuyInvalid,
  leaseOrBuyFigures,
  leaseOrBuyRuleCodes,
} from "./lease-or-buy-calc.ts";
import {
  type LeaseOrBuyFieldIssue,
  type LeaseOrBuyInput,
  leaseOrBuyFieldIssues,
  leaseOrBuyUnits,
} from "./lease-or-buy-fields.ts";

// FAMA-77 (D1311): MA-34's lease-or-buy decision from the lessee's side. A subpath export of its
// own (D814): the page calculates in the browser and the `leaseOrBuy` interpret scope recomputes
// on the server with the same code. The field rules are -fields.ts, the wire schema -schema.ts,
// the calculation and whole-set rule -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range; the whole-set rule is not judged. */
export interface LeaseOrBuyFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly LeaseOrBuyFieldIssue[];
}
export type LeaseOrBuyResult = LeaseOrBuyFigures | LeaseOrBuyInvalid | LeaseOrBuyFieldProblems;

/** MA-34's figures and claims; or the whole-set rule broken; or the field problems. */
export function calculateLeaseOrBuy(input: LeaseOrBuyInput): LeaseOrBuyResult {
  const issues = leaseOrBuyFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = leaseOrBuyUnits(input);
  const codes = leaseOrBuyRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return leaseOrBuyFigures(units);
}

export type {
  LeaseOrBuyFigures,
  LeaseOrBuyInvalid,
  LeaseOrBuyRuleCode,
  LeaseOrBuyUnitsOut,
} from "./lease-or-buy-calc.ts";
export {
  type ClaimLanguage,
  type LeaseOrBuyClaimFigures,
  type LeaseOrBuyClaimSource,
  leaseOrBuyClaimFigures,
  leaseOrBuyClaimText,
  leaseOrBuyTeaching,
} from "./lease-or-buy-claim-text.ts";
export {
  type LeaseOrBuyClaims,
  type LeaseOrBuyDecision,
  type LeaseOrBuyResidualTax,
  leaseOrBuyClaimValues,
} from "./lease-or-buy-claims.ts";
export {
  LEASE_OR_BUY_MAX_TEXT,
  type LeaseOrBuyField,
  type LeaseOrBuyFieldCode,
  type LeaseOrBuyFieldIssue,
  type LeaseOrBuyInput,
  leaseOrBuyFieldIssue,
  leaseOrBuyFieldIssues,
  leaseOrBuyFieldRange,
  leaseOrBuyFieldText,
  leaseOrBuyFieldUnits,
  leaseOrBuyFieldWhole,
  leaseOrBuyFields,
  leaseOrBuyText,
} from "./lease-or-buy-fields.ts";
