// FAMA-79 (D1315): FA-39's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { BusinessCombinationScenario } from "./business-combination-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-39: the figures the ✦ demo answer quotes, the share first, then where the cost goes. */
export function fa39Figures({ expected }: BusinessCombinationScenario): TextbookFigure[] {
  return [
    { key: "fairShare", value: expected.fairShare ?? "" },
    { key: "goodwill", value: expected.goodwill ?? "" },
    { key: "bargainGain", value: expected.bargainGain ?? "" },
    { key: "nonControllingInterest", value: expected.nonControllingInterest ?? "" },
  ];
}
