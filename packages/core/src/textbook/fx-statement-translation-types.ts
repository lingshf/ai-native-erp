// FA-32 (FAMA-63, D1251): the foreign-currency statement translation sample shape. Amounts are yuan
// or foreign currency with at most two places, rates yuan per unit with at most four, all as text.
// The textbook layer cannot import contracts, so these mirror contracts/fx-statement-translation-*.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

/** Exactly the nine inputs, in Tab order. */
export interface FxStatementTranslationSampleInputs {
  readonly totalAssets: string;
  readonly totalLiabilities: string;
  readonly paidInCapital: string;
  readonly netProfit: string;
  readonly openingRetainedEarnings: string;
  readonly openingTranslationDifference: string;
  readonly closingRate: string;
  readonly capitalRate: string;
  readonly averageRate: string;
}

/** The one claim (D1251 ④). */
export interface FxStatementTranslationSampleClaims {
  readonly differenceSign: "gain" | "loss" | "none";
}

/** The result's keys in its order. */
export interface FxStatementTranslationExpectation {
  readonly status: "calculated";
  readonly assets: string;
  readonly liabilities: string;
  readonly paidInCapital: string;
  readonly netProfit: string;
  readonly closingRetainedEarnings: string;
  readonly closingTranslationDifference: string;
  readonly translationDifference: string;
  readonly equity: string;
  readonly foreignRetainedEarnings: string;
  readonly foreignEquity: string;
  readonly claims: FxStatementTranslationSampleClaims;
}

export interface FxStatementTranslationContrast {
  readonly inputs: FxStatementTranslationSampleInputs;
  readonly expected: FxStatementTranslationExpectation;
}
export interface FxStatementTranslationScenario extends FxStatementTranslationContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}

/** One field-error case: the inputs and every issue they raise, in Tab order. */
export interface FxStatementTranslationFieldErrorCase {
  readonly inputs: FxStatementTranslationSampleInputs;
  readonly issues: readonly string[];
}
