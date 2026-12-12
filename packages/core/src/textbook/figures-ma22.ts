// FAMA-53 (D1174): MA-22's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { SalesMixScenario } from "./sales-mix-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-22: the mix unit's contribution, the break-even revenue and the target revenue. */
export function ma22Figures({ expected }: SalesMixScenario): TextbookFigure[] {
  return [
    { key: "compositeMargin", value: expected.compositeMargin },
    { key: "breakEvenRevenue", value: expected.breakEven?.revenue ?? "" },
    { key: "targetRevenue", value: expected.target?.revenue ?? "" },
  ];
}
