import {
  type SalesWithRightOfReturnFigures,
  type SalesWithRightOfReturnInvalid,
  salesWithRightOfReturnFigures,
  salesWithRightOfReturnRuleCodes,
} from "./sales-with-right-of-return-calc.ts";
import {
  type SalesWithRightOfReturnFieldIssue,
  type SalesWithRightOfReturnInput,
  salesWithRightOfReturnFieldIssues,
  salesWithRightOfReturnUnits,
} from "./sales-with-right-of-return-fields.ts";

// FAMA-94 (D1352): FA-46's sale with a right of return: the refund liability and return asset
// recognised at sale, their adjustment when the return rate is re-estimated at the balance sheet
// date, and the settlement against the units actually returned, with the revenue and cost each
// step recognises. It only calculates; nothing is posted. A subpath export of its own (D814): the
// page calculates in the browser and the `salesWithRightOfReturn` interpret scope recomputes on
// the server with the same code. The field rules are -fields.ts, the wire schema -schema.ts, the
// calculation and the whole-set rule -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range; the whole-set rule is not judged. */
export interface SalesWithRightOfReturnFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly SalesWithRightOfReturnFieldIssue[];
}
export type SalesWithRightOfReturnResult =
  | SalesWithRightOfReturnFigures
  | SalesWithRightOfReturnInvalid
  | SalesWithRightOfReturnFieldProblems;

/** FA-46's figures and claims; or the whole-set rule broken; or the field problems. */
export function calculateSalesWithRightOfReturn(
  input: SalesWithRightOfReturnInput,
): SalesWithRightOfReturnResult {
  const issues = salesWithRightOfReturnFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = salesWithRightOfReturnUnits(input);
  const codes = salesWithRightOfReturnRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return salesWithRightOfReturnFigures(units);
}

export type {
  SalesWithRightOfReturnFigures,
  SalesWithRightOfReturnInvalid,
  SalesWithRightOfReturnRuleCode,
} from "./sales-with-right-of-return-calc.ts";
export {
  type ClaimLanguage,
  type SalesWithRightOfReturnClaimFigures,
  type SalesWithRightOfReturnClaimSource,
  salesWithRightOfReturnClaimFigures,
  salesWithRightOfReturnClaimText,
  salesWithRightOfReturnFactsText,
  salesWithRightOfReturnMethodText,
  salesWithRightOfReturnTeaching,
  salesWithRightOfReturnTotalText,
} from "./sales-with-right-of-return-claim-text.ts";
export {
  type SalesWithRightOfReturnClaims,
  type SalesWithRightOfReturnReestimate,
  type SalesWithRightOfReturnSettlement,
  salesWithRightOfReturnClaimValues,
} from "./sales-with-right-of-return-claims.ts";
export {
  SALES_WITH_RIGHT_OF_RETURN_MAX_TEXT,
  SALES_WITH_RIGHT_OF_RETURN_PERCENT,
  type SalesWithRightOfReturnField,
  type SalesWithRightOfReturnFieldCode,
  type SalesWithRightOfReturnFieldIssue,
  type SalesWithRightOfReturnInput,
  salesWithRightOfReturnFieldGroups,
  salesWithRightOfReturnFieldIssue,
  salesWithRightOfReturnFieldIssues,
  salesWithRightOfReturnFieldRange,
  salesWithRightOfReturnFieldText,
  salesWithRightOfReturnFieldWhole,
  salesWithRightOfReturnFields,
  salesWithRightOfReturnText,
} from "./sales-with-right-of-return-fields.ts";
