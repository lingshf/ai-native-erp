// FAMA-24 (D993): MA-12's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { ProductMixScenario } from "./product-mix-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-12: the plan's contribution and profit, one more hour, and the by-unit contrast. */
export function ma12Figures({ expected }: ProductMixScenario): TextbookFigure[] {
  const { totals, byUnitContribution } = expected;
  return [
    { key: "contribution", value: totals.contribution },
    { key: "profit", value: totals.profit },
    { key: "extraHourContribution", value: totals.extraHourContribution },
    { key: "byUnitContributionProfit", value: byUnitContribution.profit },
    { key: "difference", value: byUnitContribution.difference },
  ];
}
