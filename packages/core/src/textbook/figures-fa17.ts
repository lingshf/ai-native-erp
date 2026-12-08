// FAMA-35 (D1068): FA-17's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { FairValueInvestmentScenario } from "./fair-value-investment-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-17: FVTPL's profit or loss, FVOCI's retained earnings and the OCI transferred into them. */
export function fa17Figures({ expected }: FairValueInvestmentScenario): TextbookFigure[] {
  return [
    { key: "profitOrLoss", value: expected.fvtpl.profitOrLoss },
    { key: "retainedEarnings", value: expected.fvoci.retainedEarnings },
    { key: "ociTransferred", value: expected.fvoci.ociTransferred },
  ];
}
