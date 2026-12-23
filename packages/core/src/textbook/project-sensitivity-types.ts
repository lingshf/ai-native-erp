// MA-40 (FAMA-87, D1332): the investment project sensitivity sample shape. Amounts and percentages
// are text with at most two places; the life and the volume are whole. The textbook layer cannot
// import contracts, so these mirror contracts/project-sensitivity-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the eight inputs, in Tab order. */
export interface ProjectSensitivitySampleInputs {
  readonly investment: string;
  readonly life: string;
  readonly volume: string;
  readonly price: string;
  readonly unitVariableCost: string;
  readonly fixedCost: string;
  readonly taxRate: string;
  readonly discountRate: string;
}

/** The five variables, in the tables' order. */
export type ProjectSensitivitySampleVariable =
  | "price"
  | "volume"
  | "unitVariableCost"
  | "fixedCost"
  | "investment";

/** The two claims (D1332 ⑤). */
export interface ProjectSensitivitySampleClaims {
  readonly runnerUp: "volume" | "unitVariableCost" | "tie";
  readonly adverseTen: {
    readonly kind: "fragile" | "robust";
    readonly variables: readonly ProjectSensitivitySampleVariable[];
  };
}

/** The NPV table's six figures, each to two places except the four-place annuity factor. */
export interface ProjectSensitivitySummary {
  readonly contributionMargin: string;
  readonly depreciation: string;
  readonly operatingCashFlow: string;
  readonly annuityFactor: string;
  readonly presentValue: string;
  readonly netPresentValue: string;
}

/** One variable's row of the break-even and sensitivity tables. */
export interface ProjectSensitivitySampleRow {
  readonly breakEven: string;
  readonly change: string;
  readonly npvAtTenPercent: string;
  readonly coefficient: string;
}

/** What a contrast fixes: the NPV table, the five coefficients and the claims. */
export interface ProjectSensitivityExpectation extends ProjectSensitivitySummary {
  readonly coefficients: Readonly<Record<ProjectSensitivitySampleVariable, string>>;
  readonly claims: ProjectSensitivitySampleClaims;
}

export interface ProjectSensitivityContrast {
  readonly inputs: ProjectSensitivitySampleInputs;
  readonly expected: ProjectSensitivityExpectation;
}
export interface ProjectSensitivityScenario extends ProjectSensitivityContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The sample's two variable tables in full, in the tables' order. */
  readonly variables: Readonly<
    Record<ProjectSensitivitySampleVariable, ProjectSensitivitySampleRow>
  >;
}

/** One error case: the inputs and every issue they raise, in Tab order. */
export interface ProjectSensitivityIssueCase {
  readonly inputs: ProjectSensitivitySampleInputs;
  readonly issues: readonly string[];
}
