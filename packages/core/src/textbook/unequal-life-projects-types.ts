// MA-45 (FAMA-97, D1362): the unequal-life projects sample shape. Amounts and the rate are text
// with at most two places; lives are whole. The textbook layer cannot import contracts, so these
// mirror contracts/unequal-life-projects-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the seven inputs, in Tab order: project A, project B, then the cost of capital. */
export interface UnequalLifeProjectsSampleInputs {
  readonly investmentA: string;
  readonly annualCashFlowA: string;
  readonly lifeA: string;
  readonly investmentB: string;
  readonly annualCashFlowB: string;
  readonly lifeB: string;
  readonly discountRate: string;
}

/** One project's shown values, top to bottom as the table lists them. */
export interface UnequalLifeProjectsSampleProject {
  readonly annuityFactor: string;
  readonly netPresentValue: string;
  readonly equivalentAnnuity: string;
  readonly timesInvested: string;
  readonly commonPeriodValue: string;
}

/** The two claims (D1362 ⑤), each judged on exact values. */
export interface UnequalLifeProjectsSampleClaims {
  readonly choice: "projectA" | "projectB" | "tie" | "neither";
  readonly naive: "agrees" | "misleads";
}

/** What a case fixes: both projects, the common period and the claims. */
export interface UnequalLifeProjectsExpectation {
  readonly projectA: UnequalLifeProjectsSampleProject;
  readonly projectB: UnequalLifeProjectsSampleProject;
  readonly commonLife: string;
  readonly claims: UnequalLifeProjectsSampleClaims;
}

export interface UnequalLifeProjectsContrast {
  readonly inputs: UnequalLifeProjectsSampleInputs;
  readonly expected: UnequalLifeProjectsExpectation;
}
export interface UnequalLifeProjectsScenario extends UnequalLifeProjectsContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface UnequalLifeProjectsIssueCase {
  readonly inputs: UnequalLifeProjectsSampleInputs;
  readonly issues: readonly string[];
}
