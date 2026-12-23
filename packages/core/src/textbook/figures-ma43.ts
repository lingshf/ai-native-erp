// FAMA-93 (D1348): MA-43's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { SafetyStockScenario } from "./safety-stock-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-43: the figures the ✦ demo answer quotes, in its order; all from the lowest option. */
export function ma43Figures({ expected }: SafetyStockScenario): TextbookFigure[] {
  const { meanDemand, lowest } = expected;
  return [
    { key: "meanDemand", value: meanDemand },
    { key: "reorderPoint", value: lowest.reorderPoint },
    { key: "stockoutCost", value: lowest.stockoutCost },
    { key: "carryingCost", value: lowest.carryingCost },
    { key: "totalCost", value: lowest.totalCost },
    { key: "safetyStock", value: lowest.safetyStock },
    { key: "expectedShortage", value: lowest.expectedShortage },
  ];
}
