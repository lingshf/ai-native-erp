// FAMA-67 (D1263): FA-35's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { ErrorCorrectionScenario } from "./error-correction-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-35: the expense adjustment and the net profit change the ✦ demo answer quotes. */
export function fa35Figures({ expected }: ErrorCorrectionScenario): TextbookFigure[] {
  return [
    { key: "expenseAdjustment", value: expected.expenseAdjustment },
    { key: "netProfitReduction", value: expected.netProfitReduction },
  ];
}
