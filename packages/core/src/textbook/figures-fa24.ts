// FAMA-48 (D1141): FA-24's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { ProvisionScenario } from "./provisions-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-24: best estimate, carrying amount, first-year interest and reimbursement asset. */
export function fa24Figures({ expected }: ProvisionScenario): TextbookFigure[] {
  return [
    { key: "bestEstimate", value: expected.bestEstimate },
    { key: "carrying", value: expected.carrying },
    { key: "firstYearInterest", value: expected.firstYearInterest },
    { key: "reimbursementAsset", value: expected.reimbursementAsset },
  ];
}
