// FAMA-82 (D1321): FA-40's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { FairValueMeasurementScenario } from "./fair-value-measurement-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-40: the figures the ✦ demo answer quotes, the two nets first, then the prices less transport. */
export function fa40Figures({ expected }: FairValueMeasurementScenario): TextbookFigure[] {
  return [
    { key: "netB", value: expected.netB },
    { key: "netA", value: expected.netA },
    { key: "fairValue", value: expected.fairValue },
    { key: "priceLessTransportA", value: expected.priceLessTransportA },
  ];
}
