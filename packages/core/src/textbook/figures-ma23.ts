// FAMA-56 (D1195): MA-23's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { CostOfCapitalScenario } from "./cost-of-capital-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-23: the two WACCs and the after-tax cost of debt. */
export function ma23Figures({ expected }: CostOfCapitalScenario): TextbookFigure[] {
  return [
    { key: "waccCapm", value: expected.waccCapm },
    { key: "waccDdm", value: expected.waccDdm },
    { key: "afterTaxDebt", value: expected.afterTaxDebt },
  ];
}
