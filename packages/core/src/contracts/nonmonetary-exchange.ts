import {
  type NonmonetaryExchangeFigures,
  type NonmonetaryExchangeInvalid,
  nonmonetaryExchangeFigures,
  nonmonetaryExchangeRuleCodes,
} from "./nonmonetary-exchange-calc.ts";
import {
  type NonmonetaryExchangeFieldIssue,
  type NonmonetaryExchangeInput,
  nonmonetaryExchangeFieldIssues,
  nonmonetaryExchangeUnits,
} from "./nonmonetary-exchange-fields.ts";

// FAMA-62 (D1240): FA-31's non-monetary asset exchange (CAS 7, 2019). A subpath export of its own
// (D814): the page calculates in the browser and the `nonmonetaryExchange` interpret scope
// recomputes on the server with the same code. The field rules are nonmonetary-exchange-fields.ts,
// the wire schema -schema.ts, the exact calculation and whole-set rules -calc.ts and the claim
// gate -claims.ts.

/** Some shown field is empty, malformed or out of range; the whole-set rules are not judged. */
export interface NonmonetaryExchangeFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly NonmonetaryExchangeFieldIssue[];
}
export type NonmonetaryExchangeResult =
  | NonmonetaryExchangeFigures
  | NonmonetaryExchangeInvalid
  | NonmonetaryExchangeFieldProblems;

/** FA-31's figures, entry and claims; or the whole-set rules broken; or the field problems. */
export function calculateNonmonetaryExchange(
  input: NonmonetaryExchangeInput,
): NonmonetaryExchangeResult {
  const issues = nonmonetaryExchangeFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = nonmonetaryExchangeUnits(input);
  const codes = nonmonetaryExchangeRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return nonmonetaryExchangeFigures(units);
}

export { hundredths } from "./job-costing-field-rule.ts";
export type {
  NonmonetaryExchangeAccount,
  NonmonetaryExchangeEntryLine,
  NonmonetaryExchangeFigures,
  NonmonetaryExchangeInvalid,
  NonmonetaryExchangeMeasure,
  NonmonetaryExchangeRuleCode,
} from "./nonmonetary-exchange-calc.ts";
export {
  type ClaimLanguage,
  type NonmonetaryExchangeClaimFigures,
  nonmonetaryExchangeClaimFigures,
  nonmonetaryExchangeClaimText,
  nonmonetaryExchangePrinciple,
  nonmonetaryExchangeRatioText,
} from "./nonmonetary-exchange-claim-text.ts";
export {
  type NonmonetaryExchangeBasis,
  type NonmonetaryExchangeClaims,
  type NonmonetaryExchangeGainLoss,
  nonmonetaryExchangeClaimValues,
} from "./nonmonetary-exchange-claims.ts";
export {
  NONMONETARY_EXCHANGE_MAX_TEXT,
  type NonmonetaryExchangeBasisChoice,
  type NonmonetaryExchangeBootDirection,
  type NonmonetaryExchangeField,
  type NonmonetaryExchangeFieldCode,
  type NonmonetaryExchangeFieldIssue,
  type NonmonetaryExchangeInput,
  nonmonetaryExchangeBases,
  nonmonetaryExchangeBootDirections,
  nonmonetaryExchangeFieldIssue,
  nonmonetaryExchangeFieldIssues,
  nonmonetaryExchangeFields,
  nonmonetaryExchangeText,
} from "./nonmonetary-exchange-fields.ts";
