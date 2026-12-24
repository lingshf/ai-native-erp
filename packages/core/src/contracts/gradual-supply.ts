import {
  type GradualSupplyFigures,
  type GradualSupplyInvalid,
  gradualSupplyFigures,
} from "./gradual-supply-calc.ts";
import {
  type GradualSupplyFieldIssue,
  type GradualSupplyInput,
  gradualSupplyFieldIssues,
  gradualSupplyUnits,
} from "./gradual-supply-fields.ts";

// FAMA-95 (D1353): MA-44's economic lot with gradual supply, and making against buying: from the
// annual demand, daily usage and carrying rate, the making option's setup cost, unit cost and
// daily output, and the buying option's order cost and unit price, each option's economic lot,
// peak and average stock, lots per year, inventory, acquisition and total cost, and which option
// costs less in total. A subpath export of its own (D814): the page calculates in the browser and
// the `gradualSupply` interpret scope recomputes on the server with the same code. The field rules
// are -fields.ts, the wire schema -schema.ts, the rule and shown figures -calc.ts, the claims
// -claims.ts and the sentences -claim-text.ts.

/** Some field is empty, malformed or out of range; the whole-set rule is not judged. */
export interface GradualSupplyFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly GradualSupplyFieldIssue[];
}
export type GradualSupplyResult =
  | GradualSupplyFigures
  | GradualSupplyInvalid
  | GradualSupplyFieldProblems;

/** MA-44's figures and claims; or the whole-set rule broken; or the field problems. */
export function calculateGradualSupply(input: GradualSupplyInput): GradualSupplyResult {
  const issues = gradualSupplyFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return gradualSupplyFigures(gradualSupplyUnits(input));
}

export {
  type GradualSupplyBuyFigures,
  type GradualSupplyFigures,
  type GradualSupplyInvalid,
  type GradualSupplyMakeFigures,
  type GradualSupplyRuleCode,
  gradualSupplyRuleCodes,
} from "./gradual-supply-calc.ts";
export {
  type ClaimLanguage,
  type GradualSupplyClaimFigures,
  type GradualSupplyClaimSource,
  gradualSupplyClaimFigures,
  gradualSupplyClaimText,
  gradualSupplyFactsText,
  gradualSupplyMethodText,
  gradualSupplyTeaching,
} from "./gradual-supply-claim-text.ts";
export {
  type GradualSupplyCheaper,
  type GradualSupplyClaims,
  type GradualSupplyTradeOff,
  gradualSupplyClaimValues,
} from "./gradual-supply-claims.ts";
export {
  GRADUAL_SUPPLY_MAX_TEXT,
  type GradualSupplyField,
  type GradualSupplyFieldCode,
  type GradualSupplyFieldGroup,
  type GradualSupplyFieldIssue,
  type GradualSupplyInput,
  gradualSupplyFieldGroups,
  gradualSupplyFieldIssue,
  gradualSupplyFieldIssues,
  gradualSupplyFieldRange,
  gradualSupplyFieldText,
  gradualSupplyFieldWhole,
  gradualSupplyFields,
  gradualSupplyText,
} from "./gradual-supply-fields.ts";
