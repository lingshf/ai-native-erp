// FAMA-55 (D1192): FA-28's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { AssetGroupImpairmentScenario } from "./asset-group-impairment-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-28: the recoverable amount, the shortfall before allocation and goodwill's write-down. */
export function fa28Figures({ expected }: AssetGroupImpairmentScenario): TextbookFigure[] {
  return [
    { key: "recoverable", value: expected.recoverable },
    { key: "loss", value: expected.loss },
    { key: "goodwillLoss", value: expected.goodwillLoss },
  ];
}
