// FAMA-66 (D1261): FA-34's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { SubsequentEventsScenario } from "./subsequent-events-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-34: the loss change and the net profit change the ✦ demo answer quotes. */
export function fa34Figures({ expected }: SubsequentEventsScenario): TextbookFigure[] {
  return [
    { key: "lossAdjustment", value: expected.lossAdjustment },
    { key: "netProfitReduction", value: expected.netProfitReduction },
  ];
}
