// FA-20 (FAMA-38, D1086): the fixed asset depreciation sample shape. Decimal strings, two places.
// The textbook layer cannot import contracts, so these mirror contracts/fixed-asset-depreciation.ts
// and -figures.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export type DepreciationSampleMethod = "straightLine" | "doubleDeclining" | "sumOfYears";
export interface DepreciationSampleInputs {
  readonly cost: string;
  readonly residualValue: string;
  readonly usefulLifeYears: string;
  readonly method: DepreciationSampleMethod;
}
export type DepreciationByMethodExpectation<T> = { readonly [M in DepreciationSampleMethod]: T };
/** One year, keys and order as the contract's row. */
export interface DepreciationRowExpectation {
  readonly year: number;
  readonly opening: string;
  readonly depreciation: string;
  readonly accumulated: string;
  readonly closing: string;
}
export interface DepreciationEntryLineExpectation {
  readonly account: "administrativeExpenses" | "accumulatedDepreciation";
  readonly side: "debit" | "credit";
  readonly amount: string;
}
/** Exactly the ten keys of the context's `result`, in order. */
export interface DepreciationContextExpectation {
  readonly status: "ok";
  readonly method: DepreciationSampleMethod;
  readonly depreciableAmount: string;
  readonly firstYear: DepreciationByMethodExpectation<string>;
  readonly scheduleRows: number;
  readonly scheduleExcerpt: readonly DepreciationRowExpectation[];
  readonly switchYear: number | null;
  readonly cappedYear: number | null;
  readonly equalYears: boolean;
  readonly entry: readonly DepreciationEntryLineExpectation[] | null;
}
/** Each method's yearly depreciation; the selected method's switch and capped years. */
export interface DepreciationContrast {
  readonly inputs: DepreciationSampleInputs;
  readonly depreciation: DepreciationByMethodExpectation<readonly string[]>;
  readonly switchYear: number | null;
  readonly cappedYear: number | null;
  readonly equalYears: boolean;
}
export interface DepreciationScenario {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  readonly inputs: DepreciationSampleInputs;
  /** Every method's full schedule. */
  readonly schedules: DepreciationByMethodExpectation<readonly DepreciationRowExpectation[]>;
  readonly expected: DepreciationContextExpectation;
}
