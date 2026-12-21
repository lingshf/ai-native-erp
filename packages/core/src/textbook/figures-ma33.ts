// FAMA-76 (D1310): MA-33's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { ProductPricingScenario } from "./product-pricing-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-33: the figures the ✦ demo answer quotes, claims first, then the details. */
export function ma33Figures({ expected }: ProductPricingScenario): TextbookFigure[] {
  return [
    { key: "unitManufacturingCost", value: expected.unitManufacturingCost },
    { key: "targetCost", value: expected.targetCost },
    { key: "costGap", value: expected.costGap },
    { key: "fullCostPlusPrice", value: expected.fullCostPlusPrice },
    { key: "unitVariableCost", value: expected.unitVariableCost },
    { key: "variableCostPlusPrice", value: expected.variableCostPlusPrice },
    { key: "unitFixedOverhead", value: expected.unitFixedOverhead },
    { key: "unitTargetProfit", value: expected.unitTargetProfit },
  ];
}
