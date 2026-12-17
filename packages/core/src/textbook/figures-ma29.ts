// FAMA-70 (D1278): MA-29's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { FundingNeedForecastScenario } from "./funding-need-forecast-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-29: N, RE and E, the numbers the ✦ demo answer quotes. */
export function ma29Figures({ expected }: FundingNeedForecastScenario): TextbookFigure[] {
  return [
    { key: "totalFinancingNeed", value: expected.totalFinancingNeed },
    { key: "retainedEarningsIncrease", value: expected.retainedEarningsIncrease },
    { key: "externalFinancing", value: expected.externalFinancing },
  ];
}
