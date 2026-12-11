// FA-25 (FAMA-50, D1149): the borrowing costs sample shape. Amounts are decimal strings with two
// places, percentages decimal strings with at most two places, months whole numbers 1 to 12. The
// textbook layer cannot import contracts, so these mirror contracts/borrowing-costs.ts, -calc.ts
// and -claims.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface BorrowingCostsSampleInputs {
  readonly start: string;
  readonly end: string;
  readonly interruption: {
    readonly from: string;
    readonly to: string;
    readonly abnormal: boolean;
  } | null;
  readonly specific: {
    readonly principal: string;
    readonly rate: string;
    readonly idleYield: string;
  };
  readonly general: readonly { readonly principal: string; readonly rate: string }[];
  readonly expenditures: readonly { readonly month: string; readonly amount: string }[];
}

/** The six claims, one value each (D1149 ③). */
export interface BorrowingCostsSampleClaims {
  readonly suspension: "noneEntered" | "normal" | "notLongEnough" | "suspended";
  readonly period: "some" | "none";
  readonly specific: "present" | "absent";
  readonly idle: "notApplicable" | "noCapitalisedMonths" | "noYield" | "noIdleFunds" | "positive";
  readonly specificAllocation:
    | "notApplicable"
    | "noInterest"
    | "noCapitalisedMonths"
    | "all"
    | "partly";
  readonly general:
    | "noCapitalisedMonths"
    | "noExcess"
    | "noGeneralBorrowing"
    | "noInterest"
    | "belowCap"
    | "atCap"
    | "capped";
}

/** Exactly the keys of the result, in its order (D1149 ②). */
export interface BorrowingCostsExpectation {
  readonly status: "calculated";
  readonly capitalisedMonths: number;
  readonly suspendedMonths: readonly number[];
  readonly claims: BorrowingCostsSampleClaims;
  readonly specificInterest: string;
  readonly periodInterest: string;
  readonly idleIncome: string;
  readonly specificCapitalised: string;
  readonly specificExpensed: string;
  readonly generalInterest: string;
  readonly capitalisationRate: string | null;
  readonly weightedExcess: string;
  readonly generalCapitalised: string;
  readonly generalExpensed: string;
  readonly totalCapitalised: string;
  readonly totalExpensed: string;
}
export interface BorrowingCostsContrast {
  readonly inputs: BorrowingCostsSampleInputs;
  readonly expected: BorrowingCostsExpectation;
}
export interface BorrowingCostsScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly inputs: BorrowingCostsSampleInputs;
  readonly expected: BorrowingCostsExpectation;
}
