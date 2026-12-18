// FAMA-71 (D1285): MA-30's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { BondValuationScenario } from "./bond-valuation-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-30: V, D and PVM, the numbers the ✦ demo answer quotes. */
export function ma30Figures({ expected }: BondValuationScenario): TextbookFigure[] {
  return [
    { key: "bondValue", value: expected.bondValue },
    { key: "valueLessPrice", value: expected.valueLessPrice },
    { key: "principalPresentValue", value: expected.principalPresentValue },
  ];
}
