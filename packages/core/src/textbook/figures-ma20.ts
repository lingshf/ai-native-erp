// FAMA-49 (D1142): MA-20's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { EconomicOrderQuantityScenario } from "./economic-order-quantity-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-20: the order quantity, its annual cost and the reorder point. */
export function ma20Figures({ expected }: EconomicOrderQuantityScenario): TextbookFigure[] {
  return [
    { key: "quantity", value: expected.quantity },
    { key: "total", value: expected.total },
    { key: "reorderPoint", value: expected.reorderPoint },
  ];
}
