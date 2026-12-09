// FAMA-38 (D1086): FA-20's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { DepreciationScenario } from "./fixed-asset-depreciation-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-20: the depreciable amount and each method's first year. */
export function fa20Figures({ expected }: DepreciationScenario): TextbookFigure[] {
  const { firstYear } = expected;
  return [
    { key: "depreciableAmount", value: expected.depreciableAmount },
    { key: "straightLineFirstYear", value: firstYear.straightLine },
    { key: "doubleDecliningFirstYear", value: firstYear.doubleDeclining },
    { key: "sumOfYearsFirstYear", value: firstYear.sumOfYears },
  ];
}
