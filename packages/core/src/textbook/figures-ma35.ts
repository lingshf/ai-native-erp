// FAMA-78 (D1312): MA-35's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { OptionValuationScenario } from "./option-valuation-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-35: the figures the ✦ demo answer quotes, claims first, then the details. */
export function ma35Figures({ expected }: OptionValuationScenario): TextbookFigure[] {
  return [
    { key: "intrinsicValue", value: expected.intrinsicValue },
    { key: "callValue", value: expected.callValue },
    { key: "timeValue", value: expected.timeValue },
    { key: "hedgeRatio", value: expected.hedgeRatio },
    { key: "borrowing", value: expected.borrowing },
    { key: "upProbability", value: expected.upProbability },
    { key: "putValue", value: expected.putValue },
  ];
}
