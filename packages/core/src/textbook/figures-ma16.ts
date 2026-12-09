// FAMA-39 (D1090): MA-16's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { TextbookFigure } from "./types.ts";
import type { VariableCostingScenario } from "./variable-costing-types.ts";

/** MA-16: both profits, the fixed overhead left in ending inventory and the difference. */
export function ma16Figures({ expected }: VariableCostingScenario): TextbookFigure[] {
  return [
    { key: "variableCostingProfit", value: expected.variableCosting.operatingProfit },
    { key: "absorptionCostingProfit", value: expected.absorptionCosting.operatingProfit },
    { key: "endingFixed", value: expected.endingFixed },
    { key: "difference", value: expected.difference },
  ];
}
