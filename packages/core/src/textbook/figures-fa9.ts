// FAMA-22 (D979): FA-9's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { InventoryWriteDownScenario } from "./fa9-inventory-write-down.ts";
import type { TextbookFigure } from "./types.ts";

/** FA-9: the totals, the net provision and the aggregate contrast. */
export function fa9Figures({ expected }: InventoryWriteDownScenario): TextbookFigure[] {
  const { totals } = expected;
  return [
    { key: "cost", value: totals.cost },
    { key: "netRealizableValue", value: totals.netRealizableValue },
    { key: "requiredAllowance", value: totals.requiredAllowance },
    { key: "existingAllowance", value: totals.existingAllowance },
    { key: "adjustment", value: totals.adjustment.amount },
    { key: "carryingAmount", value: totals.carryingAmount },
    { key: "aggregateShortfall", value: expected.aggregateShortfall },
  ];
}
