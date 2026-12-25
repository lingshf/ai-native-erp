// MA-46 (FAMA-99, D1365): the capital structure decision sample shape. Every field is text with at
// most two places. The textbook layer cannot import contracts, so these mirror
// contracts/capital-structure-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the thirteen inputs, in Tab order: company and market, then plans 1 to 3. */
export interface CapitalStructureSampleInputs {
  readonly ebit: string;
  readonly taxRate: string;
  readonly riskFree: string;
  readonly marketReturn: string;
  readonly debt1: string;
  readonly debtRate1: string;
  readonly beta1: string;
  readonly debt2: string;
  readonly debtRate2: string;
  readonly beta2: string;
  readonly debt3: string;
  readonly debtRate3: string;
  readonly beta3: string;
}

/** One plan's calculated values, top to bottom as its table lists them after the debt row. */
export interface CapitalStructureSamplePlan {
  readonly costOfEquity: string;
  readonly equityValue: string;
  readonly enterpriseValue: string;
  readonly weightedAverageCost: string;
}

/** The two claims (D1365 ⑤), each judged on exact values. */
export interface CapitalStructureSampleClaims {
  readonly best: "plan1" | "plan2" | "plan3" | "tie";
  readonly leverage: "adds" | "none";
}

/** What a case fixes: the three plans, the after-tax EBIT, the gain and the claims. */
export interface CapitalStructureExpectation {
  readonly plan1: CapitalStructureSamplePlan;
  readonly plan2: CapitalStructureSamplePlan;
  readonly plan3: CapitalStructureSamplePlan;
  readonly afterTaxEbit: string;
  readonly leverageGain: string;
  readonly claims: CapitalStructureSampleClaims;
}

export interface CapitalStructureContrast {
  readonly inputs: CapitalStructureSampleInputs;
  readonly expected: CapitalStructureExpectation;
}
export interface CapitalStructureScenario extends CapitalStructureContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface CapitalStructureIssueCase {
  readonly inputs: CapitalStructureSampleInputs;
  readonly issues: readonly string[];
}
