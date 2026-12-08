// FAMA-32 (D1047): FA-14's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { LeaseLiabilityScenario } from "./lease-liability-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-14: the lease liability, the right-of-use asset and the total interest. */
export function fa14Figures({ expected }: LeaseLiabilityScenario): TextbookFigure[] {
  return [
    { key: "leaseLiability", value: expected.leaseLiability },
    { key: "rightOfUseAsset", value: expected.rightOfUseAsset },
    { key: "totalInterest", value: expected.totalInterest },
  ];
}
