// FAMA-52 (D1173): FA-26's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { GovernmentGrantScenario } from "./government-grant-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-26: year 1's gross depreciation, deferred income released and net-method depreciation. */
export function fa26Figures({ expected }: GovernmentGrantScenario): TextbookFigure[] {
  return [
    { key: "grossDepreciation", value: expected.firstYear.grossDepreciation },
    { key: "release", value: expected.firstYear.release },
    { key: "netDepreciation", value: expected.firstYear.netDepreciation },
  ];
}
