// FAMA-69 (D1271): FA-36's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { AccountingPolicyChangeScenario } from "./accounting-policy-change-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-36: the cumulative effect and this year's net profit effect the ✦ demo answer quotes. */
export function fa36Figures({ expected }: AccountingPolicyChangeScenario): TextbookFigure[] {
  return [
    { key: "cumulativeEffect", value: expected.cumulativeEffect ?? "" },
    { key: "currentNetProfitEffect", value: expected.currentNetProfitEffect },
  ];
}
