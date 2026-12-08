// FAMA-29 (D1031): MA-15's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { JobCostingScenario } from "./job-costing-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-15: the rate, the applied overhead, the difference and the adjusted cost of goods sold. */
export function ma15Figures({ expected }: JobCostingScenario): TextbookFigure[] {
  return [
    { key: "predeterminedRate", value: expected.predeterminedRate },
    { key: "appliedOverhead", value: expected.totals.appliedOverhead },
    { key: "overheadDifference", value: expected.overheadDifference },
    { key: "adjustedCostOfGoodsSold", value: expected.adjustedCostOfGoodsSold },
  ];
}
