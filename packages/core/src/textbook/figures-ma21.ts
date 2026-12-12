// FAMA-51 (D1166): MA-21's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { HighLowScenario } from "./high-low-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-21: the variable rate, the fixed cost and the forecast cost. */
export function ma21Figures({ expected }: HighLowScenario): TextbookFigure[] {
  return [
    { key: "variableRate", value: expected.variableRate },
    { key: "fixedCost", value: expected.fixedCost },
    { key: "forecastCost", value: expected.forecastCost ?? "" },
  ];
}
