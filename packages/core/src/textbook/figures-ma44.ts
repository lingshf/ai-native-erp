// FAMA-95 (D1353): MA-44's quoted numbers, beside figures.ts so that file stays within 250 lines.
import type { GradualSupplyScenario } from "./gradual-supply-types.ts";
import type { TextbookFigure } from "./types.ts";

/** MA-44: the figures the ✦ demo answer's method sentence quotes, in its order. */
export function ma44Figures({ expected }: GradualSupplyScenario): TextbookFigure[] {
  const { make, buy } = expected;
  return [
    { key: "makeLot", value: make.lot },
    { key: "deliveryDays", value: make.deliveryDays },
    { key: "makeInventoryCost", value: make.inventoryCost },
    { key: "makeAcquisitionCost", value: make.acquisitionCost },
    { key: "makeTotalCost", value: make.totalCost },
    { key: "buyLot", value: buy.lot },
    { key: "buyInventoryCost", value: buy.inventoryCost },
    { key: "buyAcquisitionCost", value: buy.acquisitionCost },
    { key: "buyTotalCost", value: buy.totalCost },
  ];
}
