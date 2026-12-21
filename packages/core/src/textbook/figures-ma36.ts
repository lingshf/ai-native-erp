// FAMA-80 (D1316): MA-36's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { SustainableGrowthScenario } from "./sustainable-growth-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-36: the figures the ✦ demo answer quotes, in the answer's order. */
export function ma36Figures({ expected }: SustainableGrowthScenario): TextbookFigure[] {
  return [
    { key: "returnOnEquity", value: expected.returnOnEquity },
    { key: "sustainableGrowth", value: expected.sustainableGrowth },
    { key: "requiredRetention", value: expected.requiredRetention },
  ];
}
