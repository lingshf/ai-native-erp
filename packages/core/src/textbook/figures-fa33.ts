// FAMA-64 (D1256): FA-33's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { HeldForSaleScenario } from "./held-for-sale-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-33: the write-down at classification and the reversal the ✦ demo answer quotes. */
export function fa33Figures({ expected }: HeldForSaleScenario): TextbookFigure[] {
  return [
    { key: "classificationImpairment", value: expected.classificationImpairment },
    { key: "reversal", value: expected.reversal },
  ];
}
