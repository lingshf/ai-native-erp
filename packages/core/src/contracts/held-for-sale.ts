import {
  type HeldForSaleFigures,
  type HeldForSaleInvalid,
  heldForSaleFigures,
  heldForSaleRuleCodes,
} from "./held-for-sale-calc.ts";
import {
  type HeldForSaleFieldIssue,
  type HeldForSaleInput,
  heldForSaleFieldIssues,
  heldForSaleUnits,
} from "./held-for-sale-fields.ts";

// FAMA-64 (D1256): FA-33's non-current asset held for sale (CAS 42). A subpath export of its own
// (D814): the page calculates in the browser and the `heldForSale` interpret scope recomputes on
// the server with the same code. The field rules are held-for-sale-fields.ts, the wire schema
// -schema.ts, the exact calculation and whole-set rules -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range; the whole-set rules are not judged. */
export interface HeldForSaleFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly HeldForSaleFieldIssue[];
}
export type HeldForSaleResult = HeldForSaleFigures | HeldForSaleInvalid | HeldForSaleFieldProblems;

/** FA-33's figures and claims; or the whole-set rules broken; or the field problems. */
export function calculateHeldForSale(input: HeldForSaleInput): HeldForSaleResult {
  const issues = heldForSaleFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = heldForSaleUnits(input);
  const codes = heldForSaleRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return heldForSaleFigures(units);
}

export type {
  HeldForSaleFigures,
  HeldForSaleInvalid,
  HeldForSaleRuleCode,
} from "./held-for-sale-calc.ts";
export {
  type ClaimLanguage,
  type HeldForSaleClaimFigures,
  heldForSaleClaimFigures,
  heldForSaleClaimText,
  heldForSalePrinciple,
} from "./held-for-sale-claim-text.ts";
export {
  type HeldForSaleClaims,
  type HeldForSaleClassification,
  type HeldForSaleRemeasurement,
  heldForSaleClaimValues,
} from "./held-for-sale-claims.ts";
export {
  HELD_FOR_SALE_MAX_TEXT,
  type HeldForSaleField,
  type HeldForSaleFieldCode,
  type HeldForSaleFieldIssue,
  type HeldForSaleInput,
  heldForSaleFieldCents,
  heldForSaleFieldIssue,
  heldForSaleFieldIssues,
  heldForSaleFields,
  heldForSaleFieldText,
  heldForSaleText,
} from "./held-for-sale-fields.ts";
