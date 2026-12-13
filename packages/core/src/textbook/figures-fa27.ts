// FAMA-54 (D1183): FA-27's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { InvestmentPropertyScenario } from "./investment-property-types.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-27: year 1's cost model depreciation, the end carrying amount and the cumulative difference. */
export function fa27Figures({ expected }: InvestmentPropertyScenario): TextbookFigure[] {
  return [
    { key: "costDepreciation", value: expected.depreciation[0] ?? "" },
    { key: "costCarrying", value: expected.end.costCarrying },
    { key: "cumulative", value: expected.totals.difference },
  ];
}
