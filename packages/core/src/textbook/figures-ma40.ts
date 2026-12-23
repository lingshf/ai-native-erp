// FAMA-87 (D1332): MA-40's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { ProjectSensitivityScenario } from "./project-sensitivity-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-40: the figures the ✦ demo answer quotes, in the answer's order. */
export function ma40Figures({ expected, variables }: ProjectSensitivityScenario): TextbookFigure[] {
  return [
    { key: "netPresentValue", value: expected.netPresentValue },
    { key: "priceBreakEven", value: variables.price.breakEven },
    { key: "priceCoefficient", value: expected.coefficients.price },
    { key: "unitVariableCostCoefficient", value: expected.coefficients.unitVariableCost },
  ];
}
