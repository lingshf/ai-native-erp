// FAMA-88 (D1336): FA-43's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { SaleLeasebackScenario } from "./sale-leaseback-types.ts";
import type { TextbookFigure } from "./types.ts";

/**
 * FA-43: the figures the ✦ demo answer quotes, in its order: the annuity factor, the lease
 * value, the right-of-use asset, the leaseback at market terms, the gain recognised, the extra
 * financing, the total gain and the part retained.
 */
export function fa43Figures({ expected }: SaleLeasebackScenario): TextbookFigure[] {
  return [
    { key: "annuityFactor", value: expected.annuityFactor },
    { key: "presentValue", value: expected.presentValue },
    { key: "rightOfUseAsset", value: expected.rightOfUseAsset },
    { key: "marketValue", value: expected.marketValue },
    { key: "recognisedGain", value: expected.recognisedGain },
    { key: "offMarketAmount", value: expected.offMarketAmount },
    { key: "totalGain", value: expected.totalGain },
    { key: "retainedGain", value: expected.retainedGain },
  ];
}
