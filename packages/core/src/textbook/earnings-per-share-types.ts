// FA-23 (FAMA-46, D1135): the earnings per share sample shape. Amounts are decimal strings with two
// places, share counts whole numbers. The textbook layer cannot import contracts, so these mirror
// contracts/earnings-per-share.ts and -calc.ts.
import type { TextbookReference, TextbookSourceKind } from "./types.ts";

export interface EpsShareChangeSample {
  readonly month: number;
  readonly shares: string;
}
export interface EpsOptionSample {
  readonly count: string;
  readonly exercisePrice: string;
  readonly averagePrice: string;
}
export interface EpsConvertibleSample {
  readonly interest: string;
  readonly taxRate: string;
  readonly shares: string;
}
export interface EarningsPerShareSampleInputs {
  readonly profit: string;
  readonly preferredDividends: string;
  readonly openingShares: string;
  readonly changes: readonly EpsShareChangeSample[];
  readonly options: readonly EpsOptionSample[];
  readonly convertibles: readonly EpsConvertibleSample[];
}
export interface EpsStepExpectation {
  readonly id: "O1" | "O2" | "C1" | "C2";
  readonly ranked: boolean;
  readonly incrementalEarnings: string;
  readonly incrementalShares: string;
  readonly incrementalEps: string | null;
  readonly epsAfter: string | null;
  readonly included: boolean;
  readonly unchanged: boolean;
}
/** Exactly the keys of the result (D1135 ④); `steps` in trial order, unranked options last. */
export interface EarningsPerShareExpectation {
  readonly status: "ok";
  readonly available: string;
  readonly weightedShares: string;
  readonly basic: string;
  readonly steps: readonly EpsStepExpectation[];
  readonly diluted: string;
  readonly loss: boolean;
}
export interface EarningsPerShareContrast {
  readonly inputs: EarningsPerShareSampleInputs;
  readonly expected: EarningsPerShareExpectation;
}
export interface EarningsPerShareScenario extends EarningsPerShareContrast {
  readonly id: string;
  readonly title: string;
  readonly source: TextbookSourceKind;
  readonly references: readonly TextbookReference[];
}
