// FAMA-30 (D1042): FA-12's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { EquityMethodScenario } from "./equity-method-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-12: the share of fair value, the bargain gain, the ending carrying and the profit impact. */
export function fa12Figures({ expected }: EquityMethodScenario): TextbookFigure[] {
  return [
    { key: "shareOfFairValue", value: expected.shareOfFairValue },
    { key: "bargainGain", value: expected.bargainGain },
    { key: "endingCarrying", value: expected.endingCarrying },
    { key: "profitImpact", value: expected.profitImpact },
  ];
}
