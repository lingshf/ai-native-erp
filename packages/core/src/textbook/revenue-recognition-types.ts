// FA-21 (FAMA-41, D1103): the revenue recognition sample shape. Decimal strings, two places. The
// textbook layer cannot import contracts, so these mirror contracts/revenue-recognition.ts and
// -calc.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface RevenueRecognitionSampleObligation {
  readonly ssp: string;
  readonly method: "point" | "over";
  readonly satisfied: boolean;
  /** Percent, for `over`; empty for `point`. */
  readonly progress: string;
}
export interface RevenueRecognitionSampleInputs {
  readonly transactionPrice: string;
  readonly obligations: readonly RevenueRecognitionSampleObligation[];
  readonly received: string;
}
export type RevenueObligationExpectation = {
  readonly index: number;
  readonly ssp: string;
} & (
  | { readonly method: "point"; readonly satisfied: boolean }
  | { readonly method: "over"; readonly progressBp: number }
) & { readonly allocated: string; readonly recognised: string };
/** Exactly the keys of the result, in order (D1103 ⑤). */
export interface RevenueRecognitionExpectation {
  readonly status: "ok";
  readonly transactionPrice: string;
  readonly sspTotal: string;
  readonly discount: string;
  readonly obligations: readonly RevenueObligationExpectation[];
  readonly recognisedTotal: string;
  readonly received: string;
  readonly gap: string;
  readonly gapSide: "receivedExceeds" | "recognisedExceeds" | "equal";
  readonly assumption: "noDueUnpaidConsideration";
}
export interface RevenueRecognitionContrast {
  readonly inputs: RevenueRecognitionSampleInputs;
  readonly expected: RevenueRecognitionExpectation;
}
export interface RevenueRecognitionScenario extends RevenueRecognitionContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
  /** The page's names for the obligations, in Chinese and English; never sent (D1103 ⑤). */
  readonly names: { readonly zh: readonly string[]; readonly en: readonly string[] };
}
