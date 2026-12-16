// FAMA-63 (D1251): FA-32's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { FxStatementTranslationScenario } from "./fx-statement-translation-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-32: this year's difference and the closing balance the ✦ demo answer quotes. */
export function fa32Figures({ expected }: FxStatementTranslationScenario): TextbookFigure[] {
  return [
    { key: "translationDifference", value: expected.translationDifference },
    { key: "closingTranslationDifference", value: expected.closingTranslationDifference },
  ];
}
