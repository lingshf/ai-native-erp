import {
  type FundingNeedForecastFigures,
  type FundingNeedForecastInvalid,
  fundingNeedForecastFigures,
  fundingNeedForecastRuleCodes,
} from "./funding-need-forecast-calc.ts";
import {
  type FundingNeedForecastFieldIssue,
  type FundingNeedForecastInput,
  fundingNeedForecastFieldIssues,
  fundingNeedForecastUnits,
} from "./funding-need-forecast-fields.ts";

// FAMA-70 (D1278): MA-29's funding need forecast by the percentage of sales. A subpath export of
// its own (D814): the page calculates in the browser and the `fundingNeedForecast` interpret
// scope recomputes on the server with the same code. The field rules are -fields.ts, the wire
// schema -schema.ts, the calculation and whole-set rule -calc.ts and the claim gate -claims.ts.

/** Some field is empty, malformed or out of range; the whole-set rule is not judged. */
export interface FundingNeedForecastFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly FundingNeedForecastFieldIssue[];
}
export type FundingNeedForecastResult =
  | FundingNeedForecastFigures
  | FundingNeedForecastInvalid
  | FundingNeedForecastFieldProblems;

/** MA-29's figures and claims; or the whole-set rule broken; or the field problems. */
export function calculateFundingNeedForecast(
  input: FundingNeedForecastInput,
): FundingNeedForecastResult {
  const issues = fundingNeedForecastFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  const units = fundingNeedForecastUnits(input);
  const codes = fundingNeedForecastRuleCodes(units);
  if (codes.length)
    return { status: "invalid", issues: codes.map((code) => ({ path: [] as const, code })) };
  return fundingNeedForecastFigures(units);
}

export type {
  FundingNeedForecastCents,
  FundingNeedForecastFigures,
  FundingNeedForecastInvalid,
  FundingNeedForecastRuleCode,
} from "./funding-need-forecast-calc.ts";
export {
  type ClaimLanguage,
  type FundingNeedForecastClaimFigures,
  type FundingNeedForecastClaimSource,
  fundingNeedForecastClaimFigures,
  fundingNeedForecastClaimText,
  fundingNeedForecastTeaching,
} from "./funding-need-forecast-claim-text.ts";
export {
  type FundingNeedForecastClaims,
  type FundingNeedForecastFinancing,
  type FundingNeedForecastSales,
  fundingNeedForecastClaimValues,
} from "./funding-need-forecast-claims.ts";
export {
  FUNDING_NEED_FORECAST_MAX_TEXT,
  type FundingNeedForecastField,
  type FundingNeedForecastFieldCode,
  type FundingNeedForecastFieldIssue,
  type FundingNeedForecastInput,
  fundingNeedForecastFieldIssue,
  fundingNeedForecastFieldIssues,
  fundingNeedForecastFields,
  fundingNeedForecastFieldText,
  fundingNeedForecastFieldUnits,
  fundingNeedForecastText,
} from "./funding-need-forecast-fields.ts";
