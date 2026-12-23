// FAMA-86 (D1331): FA-42's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { EquityMethodTransitionScenario } from "./equity-method-transition-types.ts";
import type { TextbookFigure } from "./types.ts";

/**
 * FA-42: the figures the ✦ demo answer quotes, each without a sign as the answer has none: the
 * three shares, the adjusted carrying amount, the cost-less-share difference, the disposal gain
 * and this year's investment income.
 */
export function fa42Figures({ expected }: EquityMethodTransitionScenario): TextbookFigure[] {
  return [
    { key: "priorShare", value: expected.priorShare },
    { key: "currentShare", value: expected.currentShare },
    { key: "ociShare", value: expected.ociShare },
    { key: "adjustedCarryingAmount", value: expected.adjustedCarryingAmount },
    { key: "costLessShare", value: expected.costLessShare },
    { key: "disposalGain", value: expected.disposalGain },
    { key: "investmentIncome", value: expected.investmentIncome },
  ];
}
