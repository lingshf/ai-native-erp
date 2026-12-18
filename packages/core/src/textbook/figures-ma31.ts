// FAMA-72 (D1290): MA-31's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { StockValuationScenario } from "./stock-valuation-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-31: V, D and D1, the numbers the ✦ demo answer quotes. */
export function ma31Figures({ expected }: StockValuationScenario): TextbookFigure[] {
  return [
    { key: "shareValue", value: expected.shareValue },
    { key: "valueLessPrice", value: expected.valueLessPrice },
    { key: "nextDividend", value: expected.nextDividend },
  ];
}
