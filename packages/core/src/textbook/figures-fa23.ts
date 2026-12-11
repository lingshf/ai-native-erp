// FAMA-46 (D1135): FA-23's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { EarningsPerShareScenario } from "./earnings-per-share-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-23: weighted average shares, basic and diluted earnings per share. */
export function fa23Figures({ expected }: EarningsPerShareScenario): TextbookFigure[] {
  return [
    { key: "weightedShares", value: expected.weightedShares },
    { key: "basicEps", value: expected.basic },
    { key: "dilutedEps", value: expected.diluted },
  ];
}
