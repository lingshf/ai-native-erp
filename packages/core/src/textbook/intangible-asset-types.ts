// FA-22 (FAMA-43, D1129): the intangible asset sample shape. Decimal strings, two places. The
// textbook layer cannot import contracts, so these mirror contracts/intangible-asset.ts and
// -calc.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface IntangibleAssetSampleInputs {
  readonly research: string;
  readonly developmentExpensed: string;
  readonly developmentCapitalised: string;
  readonly lifeYears: string;
  readonly startMonth: string;
  readonly impairment: { readonly year: string; readonly recoverable: string } | null;
}
export interface IntangibleYearExpectation {
  readonly seq: number;
  readonly months: number;
  readonly amortisation: string;
  readonly impairment: string;
  readonly carryingEnd: string;
}
export interface IntangibleImpairmentExpectation {
  readonly year: number;
  readonly recoverable: string;
  readonly carryingBefore: string;
  readonly loss: string;
}
/** Exactly the keys of the result (D1129 ④). */
export interface IntangibleAssetExpectation {
  readonly status: "ok";
  readonly expensed: {
    readonly research: string;
    readonly development: string;
    readonly total: string;
  };
  readonly capitalised: string;
  readonly lifeYears: number;
  readonly startMonth: number;
  readonly years: readonly IntangibleYearExpectation[];
  readonly impairment: IntangibleImpairmentExpectation | null;
  readonly firstYearExpense: string;
}
export interface IntangibleAssetContrast {
  readonly inputs: IntangibleAssetSampleInputs;
  readonly expected: IntangibleAssetExpectation;
}
export interface IntangibleAssetScenario extends IntangibleAssetContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's project name in Chinese and English; never sent (D1129 ④). */
  readonly names: { readonly zh: string; readonly en: string };
}
