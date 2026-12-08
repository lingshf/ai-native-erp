// FAMA-34 (D1059): FA-16's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { FvociDebtScenario } from "./fvoci-debt-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-16: the total interest income, the OCI reclassified on disposal and the total gain. */
export function fa16Figures({ expected }: FvociDebtScenario): TextbookFigure[] {
  return [
    { key: "totalInterestIncome", value: expected.totalInterestIncome },
    { key: "ociReclassified", value: expected.disposal.ociReclassified },
    { key: "totalGain", value: expected.disposal.totalGain },
  ];
}
