import { type PortfolioRiskFigures, portfolioRiskFigures } from "./portfolio-risk-calc.ts";
import {
  type PortfolioRiskFieldIssue,
  type PortfolioRiskInput,
  portfolioRiskFieldIssues,
  portfolioRiskUnits,
} from "./portfolio-risk-fields.ts";

// FAMA-83 (D1322): MA-38's expected return and standard deviation of a two-security portfolio,
// against the weighted average of the two standard deviations. A subpath export of its own
// (D814): the page calculates in the browser and the `portfolioRisk` interpret scope recomputes on
// the server with the same code. The field rules are -fields.ts, the wire schema -schema.ts, the
// calculation -calc.ts and the claim gate -claims.ts. There is no whole-set rule.

/** Some field is empty, malformed or out of range. */
export interface PortfolioRiskFieldProblems {
  readonly status: "fieldIssues";
  readonly issues: readonly PortfolioRiskFieldIssue[];
}
export type PortfolioRiskResult = PortfolioRiskFigures | PortfolioRiskFieldProblems;

/** MA-38's figures and claim, or the field problems. */
export function calculatePortfolioRisk(input: PortfolioRiskInput): PortfolioRiskResult {
  const issues = portfolioRiskFieldIssues(input);
  if (issues.length) return { status: "fieldIssues", issues };
  return portfolioRiskFigures(portfolioRiskUnits(input));
}

export {
  integerSquareRoot,
  type PortfolioRiskFigures,
  type PortfolioRiskRow,
  portfolioRiskRows,
} from "./portfolio-risk-calc.ts";
export {
  type ClaimLanguage,
  type PortfolioRiskClaimFigures,
  type PortfolioRiskClaimSource,
  portfolioRiskClaimFigures,
  portfolioRiskClaimText,
  portfolioRiskTeaching,
} from "./portfolio-risk-claim-text.ts";
export {
  type PortfolioRiskChoice,
  type PortfolioRiskClaims,
  portfolioRiskClaimValues,
} from "./portfolio-risk-claims.ts";
export {
  PORTFOLIO_RISK_MAX_TEXT,
  type PortfolioRiskField,
  type PortfolioRiskFieldCode,
  type PortfolioRiskFieldIssue,
  type PortfolioRiskInput,
  portfolioRiskFieldIssue,
  portfolioRiskFieldIssues,
  portfolioRiskFieldRange,
  portfolioRiskFieldSigned,
  portfolioRiskFieldText,
  portfolioRiskFields,
  portfolioRiskText,
} from "./portfolio-risk-fields.ts";
